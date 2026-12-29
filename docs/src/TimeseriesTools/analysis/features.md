```@meta
CurrentModule = TimeseriesTools
```

# Feature extraction

A *feature* such as the variance or dominant frequency assigns one number to a time
series. A set of features gives a vector of fixed length for classification,
clustering, or regression, even when the recordings differ in length.

| Feature set | Contents | Package |
|:---|:---|:---|
| `catch22` | 22 features selected for [time-series classification](https://doi.org/10.1007/s10618-019-00647-x) | [Catch22.jl](https://github.com/brendanjohnharris/Catch22.jl) |
| `catch24` | `catch22` plus the mean and standard deviation | Catch22.jl |
| `catchaMouse16` | 16 features for functional magnetic resonance imaging (fMRI) | [CatchaMouse16.jl](https://github.com/brendanjohnharris/CatchaMouse16.jl) |
| `hctsa` | 6406 features from `pyhctsa` | [PyHCTSA.jl](https://github.com/brendanjohnharris/PyHCTSA.jl) |
| `hctsa90` | 5124 features from the fastest 90% of master operations | PyHCTSA.jl |

`catch22` and `catchaMouse16` are subsets of the `hctsa` library. Both use the `FeatureSet`
type from [TimeseriesFeatures.jl](https://github.com/brendanjohnharris/TimeseriesFeatures.jl).

```julia
using Pkg
Pkg.add(["Catch22", "CatchaMouse16"])
```

## Computing features

We simulate 100 time series of 10 s each, one per column. Half contain a 2 Hz
oscillation in noise and half contain noise alone.

```@example features
using TimeseriesTools, Catch22, Random
Random.seed!(1)
t = 0:0.01:10
noise() = randn(length(t))
rhythm() = 0.4 .* sin.(2π .* (2 .* t .+ rand()))   # random phase
class = repeat(["rhythm", "noise"], inner = 50)
x = [c == "rhythm" ? noise() .+ rhythm() : noise() for c in class]
X = Timeseries(stack(x), t, Obs(1:100))            # one series per column
size(X)
```

`c22` computes the same features as `catch22` using short names. The resulting
`FeatureArray` has 22 rows, one per feature, and 100 columns, one per series.

```@example features
F = c22(X)
```

Index the rows of `F` by feature name and look up the definitions in `c22`.

```@example features
F[:low_freq_power][1:3]
```

```@example features
getdescriptions(c22[[:low_freq_power, :forecast_error]])
```

## Input data

`catch22` standardizes each series by subtracting the mean and dividing by the standard
deviation. Times may have units but do not enter the calculation, so [resample](interpolation.md)
the series at a common rate before comparing features. For values with units, use `ustripall(X)`.

For unequal lengths, pass a vector of univariate series. `Obs` labels the columns
of the result.

```@example features
xs = [X[1:40, 1], X[:, 2]]
G = c22(ToolsArray(xs, Obs([:short, :long])))
G[[:dfa, :rs_range], :]
```

`:dfa` needs about 80 samples, twice the length of `:short`. `ismasked` identifies
a `NaN` that the C library would replace with a numerical value on finite input.
`applymask` makes that substitution.

```@example features
ismasked(G[:dfa][1]), applymask(G)[:dfa][1]
```

Check for constant series with `findall(allequal, eachcol(X))` **before filtering**.
A constant series gives 22 `NaN`s, but rounding errors during filtering can give
spurious finite features. A series containing `NaN` or `Inf` gives 22 unflagged
`NaN`s. Use [`impute`](@ref) to fill gaps first.

## Classification

The series with a 2 Hz oscillation tend to have more low-frequency power and smaller
forecast errors. The two classes overlap near `low_freq_power = 0.23`.

```@example features
using CairoMakie, TimeseriesMakie
fig = Figure(size = (720, 320))
left = Axis(fig[1, 1]; title = "One series of each class",
            xlabel = "Time (s)", yticks = ([0, 8], ["rhythm", "noise"]))
lines!(left, X[:, 1])
lines!(left, X[:, 100] .+ 8)
right = Axis(fig[1, 2]; title = "Two features of every series",
             xlabel = "low_freq_power", ylabel = "forecast_error")
for c in unique(class)
    points = F[[:low_freq_power, :forecast_error], class .== c]
    scatter!(right, parent(points); label = c)
end
axislegend(right)
fig
```

We reserve every second series for testing, leaving 25 training examples of each class.
Since the features have different scales, we standardize each *feature* across the
training series and apply the [fitted normalization](../../Normalization/index.md#New-data)
to both sets.

```@example features
train, test = 1:2:99, 2:2:100
scaling = fit(ZScore, F[:, train]; dims = 2)   # mean and sd per feature
Z = normalize(F, scaling)
all(isfinite, Z)
```

Check that all features are finite. A single `NaN` in the training set would make every
distance undefined.

The nearest-centroid classifier assigns each test series to the class with the nearest
mean feature vector in Euclidean distance.

```@example features
using Statistics
members(c) = filter(i -> class[i] == c, train)
centers = Dict(c => mean(Z[:, members(c)]; dims = 2)
               for c in unique(class))
distance(z, c) = sum(abs2, z .- vec(centers[c]))
nearest(z) = argmin(c -> distance(z, c), keys(centers))
accuracy = mean(nearest(Z[:, i]) == class[i] for i in test)
```

The classifier identifies 47 of the 50 test series correctly, compared with 25 expected
by chance.

[MLJ.jl](https://github.com/JuliaAI/MLJ.jl) takes one row per series and a categorical
response. Here we fit a logistic classifier to the same training data.

```julia
import MLJ, MLJLinearModels
data = MLJ.table(permutedims(parent(Z)); names = getnames(F))
y = MLJ.coerce(class, MLJ.Multiclass)
model = MLJLinearModels.LogisticClassifier()
m = MLJ.machine(model, data, y)
MLJ.fit!(m; rows = train)
mean(MLJ.predict_mode(m; rows = test) .== y[test])
```

## CatchaMouse16

Join `c22` and `c16` (the short names of `catchaMouse16`) with `+` to compute all 38 features.

```@example features
using CatchaMouse16
both = (c22 + c16)(X)
size(both), count(isnan, both[:dfa_longscale_fit])
```

In series of fewer than 200 samples, `:outlier_asymmetry` is `NaN`.
Even with 1001 samples, `:dfa_longscale_fit` fails for one series here.
`CatchaMouse16` has no equivalent of `ismasked` or `applymask`.

## PyHCTSA

`PyHCTSA` 0.2.0 installs a Python environment of about 870 MB on first load.

```julia
using Pkg
Pkg.add("PyHCTSA")
```

Select a subset by name or by keyword (the Python module name).

```julia
using PyHCTSA
hctsa[[:ac_1, :ac_2]](X)
```

For example, `hctsa[findall(==(["distribution"]), getkeywords(hctsa))]` selects
the distribution features. Failed calculations give `NaN`.

## Parallel computation

Feature sets process series sequentially by default. For `c22` or `c16`, use
[MoreMaps](../../MoreMaps/index.md) to distribute series over threads and log progress.

```julia
using MoreMaps
F = c22(X; chart = Chart(Threaded(), LogLogger()))
```

**Using threads with `PyHCTSA` can crash Julia.** Load `PyHCTSA` and `MoreMaps` on
[worker processes](../../MoreMaps/backends.md#Pmap) and use `chart = Chart(Pmap())`.

## Saving features

Save the labeled `FeatureArray` and class labels together with
[`jldsave`](../base/io.md#Spectra-and-several-arrays).

```julia
using JLD2
jldsave("features.jld2"; F, class)
load("features.jld2", "F")
```

## Your own features

`Feature` associates a function with a name, description, and keywords.
Here we add the standard deviation and largest absolute step to `c22`.

```@example features
largest_step(x) = maximum(abs, diff(x))
sd = Feature(std, :sd, "Standard deviation", ["spread"])
max_step = Feature(largest_step, :max_step, "Largest step", ["jumps"])
own = c22 + FeatureSet([sd, max_step])
own(X)[[:sd, :max_step], 1:3]
```

See [Building feature sets](featuresets.md) to share a calculation between features
or compare pairs of channels.
