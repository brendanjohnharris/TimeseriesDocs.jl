```@meta
CurrentModule = TimeseriesTools
```

# Feature extraction

A *feature* summarizes a time series with a number, such as the power in a frequency band.
A set of features gives a vector of the same length for each recording, even if the recordings differ in duration.
Here we use these vectors to distinguish a 2 Hz oscillation in noise from noise alone.

Install [Catch22](https://github.com/brendanjohnharris/Catch22.jl) and [CatchaMouse16](https://github.com/brendanjohnharris/CatchaMouse16.jl) for two sets of features from the *hctsa* library.

```julia
using Pkg
Pkg.add(["Catch22", "CatchaMouse16"])
```

## Computing features

Each column of `X` contains 10 s of noise.
The first 50 columns also contain the oscillation, with a different starting phase in each recording.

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

`catch22` computes [22 features selected for time-series classification](https://doi.org/10.1007/s10618-019-00647-x).
Use `c22` for the same features with shorter names.

```@example features
F = c22(X)
F[1:3, 1:3]
```

The feature names replace the time axis in the resulting `FeatureArray`.
For example, `:low_freq_power` selects the row with the power in the lowest fifth of frequencies.

```@example features
F[:low_freq_power][1:3]
```

Use `getdescriptions` on the feature set to look up the definitions.

```@example features
getdescriptions(c22[[:low_freq_power, :forecast_error]])
```

## Classification

The left panel shows one recording of each class.
In the right panel, each point gives the low-frequency power and forecast error of one recording.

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

The recordings with the oscillation tend to have more low-frequency power and smaller forecast errors.
The two classes overlap near `low_freq_power = 0.23`.

To classify the recordings using all 22 features, we reserve every second recording for testing.
The training set then has 25 examples of each class.
The features have different scales, so we standardize each row of `F`.
Estimate the mean and standard deviation on the training data alone, then apply the [same normalization](../../Normalization/index.md#New-data) to both sets.

```@example features
train, test = 1:2:99, 2:2:100
scaling = fit(ZScore, F[:, train]; dims = 2)   # mean and sd per feature
Z = normalize(F, scaling)
all(isfinite, Z)
```

Check that all the values are finite. A single `NaN` in a feature vector makes the distance to that vector undefined.

The center of each class is the mean of the feature vectors of its training examples.
A nearest-centroid classifier assigns each test recording to the class with the closer center, here by Euclidean distance.

```@example features
using Statistics
members(c) = filter(i -> class[i] == c, train)
centers = Dict(c => mean(Z[:, members(c)]; dims = 2)
               for c in unique(class))
distance(z, c) = sum(abs2, z .- vec(centers[c]))
nearest(z) = argmin(c -> distance(z, c), keys(centers))
accuracy = mean(nearest(Z[:, i]) == class[i] for i in test)
```

The classifier identifies 47 of the 50 test recordings correctly, compared with 25 expected by chance.

### Using MLJ

For a logistic classifier in [MLJ](https://github.com/JuliaAI/MLJ.jl), transpose the array so that each recording occupies one row.
`MLJ.coerce` converts the class labels to a categorical response.

```julia
import MLJ, MLJLinearModels
data = MLJ.table(permutedims(parent(Z)); names = getnames(F))
y = MLJ.coerce(class, MLJ.Multiclass)
model = MLJLinearModels.LogisticClassifier()
m = MLJ.machine(model, data, y)
MLJ.fit!(m; rows = train)
mean(MLJ.predict_mode(m; rows = test) .== y[test])
```

## Input data

`catch22` uses the samples in order and ignores the time axis.
[Resample](interpolation.md) recordings at a common rate before comparing features.
Times can have units. For values with units, pass `ustripall(X)`.

Before computing the features, `catch22` subtracts the mean of each series and divides by the standard deviation.
If you need the original mean and standard deviation as features too, use `catch24`.

### Series of different lengths

For recordings of different lengths, pass a vector of univariate series.
Here we shorten the first recording to 40 samples and use `Obs` to label the columns in the result.

```@example features
xs = [X[1:40, 1], X[:, 2]]
G = c22(ToolsArray(xs, Obs([:short, :long])))
G[[:dfa, :rs_range], :]
```

The short series gives `NaN` for `:dfa`, which needs about 80 samples.
`ismasked` identifies a `NaN` that the C implementation of Catch22 would have replaced with a numerical value.
To make the same substitution, use `applymask`.

```@example features
ismasked(G[:dfa][1]), applymask(G)[:dfa][1]
```

A constant series gives 22 `NaN`s.
If you filter the recordings, first check for constant series with `findall(allequal, eachcol(X))`, since rounding errors during filtering can introduce variation.
A series containing `NaN` or `Inf` gives 22 unflagged `NaN`s. [Fill gaps](interpolation.md#Missing-values) before computing the features.

## CatchaMouse16

`catchaMouse16` provides 16 features for functional magnetic resonance imaging (fMRI) recordings.
Use `c16` for short names and `+` to combine the two sets.

```@example features
using CatchaMouse16
both = (c22 + c16)(X)
size(both), count(isnan, both[:dfa_longscale_fit])
```

Even with 1001 samples, `:dfa_longscale_fit` gives `NaN` for one recording.
In recordings shorter than 200 samples, `:outlier_asymmetry` can also give `NaN`.
`CatchaMouse16` does not flag these values.

## PyHCTSA

[PyHCTSA](https://github.com/brendanjohnharris/PyHCTSA.jl) installs a Python environment on first load.

```julia
using Pkg
Pkg.add("PyHCTSA")
```

`hctsa` contains 6406 features. To compute a subset, index the set with a vector of names.

```julia
using PyHCTSA
hctsa[[:ac_1, :ac_2]](X)
```

The Python module name serves as a [keyword for selecting features](featuresets.md#Choosing-features).
`hctsa90` omits the slowest operations, leaving 5124 features. Failed calculations give `NaN`.

## Parallel computation

By default, feature sets process one recording at a time.
For `c22` or `c16`, use a [MoreMaps chart](../../MoreMaps/index.md) to distribute recordings over threads and log progress.

```julia
using MoreMaps
F = c22(X; chart = Chart(Threaded(), LogLogger()))
```

!!! warning
    Evaluating `PyHCTSA` features on multiple threads can crash Julia.
    Load `PyHCTSA` and `MoreMaps` on [worker processes](../../MoreMaps/backends.md#Pmap) and use `chart = Chart(Pmap())`.

## Saving features

[Save the feature array and class labels](../base/io.md#Spectra-and-several-arrays) together with `jldsave`.
Comparing the dimensions after loading checks that the feature names and recording indices of `F` are intact.

```@example features
using JLD2
path = joinpath(mktempdir(), "features.jld2")
jldsave(path; F, class)
dims(load(path, "F")) == dims(F)
```

## Your own features

`Feature` associates a function with a name, description, and keywords.
Here we add the standard deviation and the largest absolute difference between consecutive samples to `c22`.

```@example features
largest_step(x) = maximum(abs, diff(x))
sd = Feature(std, :sd, "Standard deviation", ["spread"])
max_step = Feature(largest_step, :max_step, "Largest step", ["jumps"])
own = c22 + FeatureSet([sd, max_step])
own(X)[[:sd, :max_step], 1:3]
```

See [Building feature sets](featuresets.md) to share a calculation between features or compare pairs of channels.
