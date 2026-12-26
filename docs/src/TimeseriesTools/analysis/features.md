```@meta
CurrentModule = TimeseriesTools
```

# Feature extraction

To classify or cluster time series, first describe each one by a set of numbers called *features*, such
as its variance or its dominant frequency. Each series, whatever its length, then becomes a short vector,
which most methods for classification, clustering, and regression take as input.

| Features | Function | Package |
|:---|:---|:---|
| 22 for general use | `catch22` | [Catch22.jl](https://github.com/brendanjohnharris/Catch22.jl) |
| The same 22, the mean, and the standard deviation | `catch24` | Catch22.jl |
| 16 for fMRI recordings | `catchaMouse16` | [CatchaMouse16.jl](https://github.com/brendanjohnharris/CatchaMouse16.jl) |
| 6406, the whole `hctsa` library | `hctsa` | [PyHCTSA.jl](https://github.com/brendanjohnharris/PyHCTSA.jl) |
| 5124, without the slowest | `hctsa90` | PyHCTSA.jl |
| Your own | `Feature`, `FeatureSet` | [TimeseriesFeatures.jl](https://github.com/brendanjohnharris/TimeseriesFeatures.jl) |

All four packages use the `Feature` and `FeatureSet` types of `TimeseriesFeatures`.
You can join their sets with `+` and compute the features in one call on a `TimeseriesTools` array.

The features of `catch22` [did well in many classification problems](https://doi.org/10.1007/s10618-019-00647-x).
Both small sets, of 22 and of 16 features, were selected from the `hctsa` library. `PyHCTSA` computes its
features in Python.

Install the two packages for the small sets first.

```julia
using Pkg
Pkg.add(["Catch22", "CatchaMouse16"])
```

## Computing features

The example has 100 series of 10 s each. Half of them contain a weak 2 Hz rhythm, and the other half are
only noise. The series are the columns of one array:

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

`c22` computes the 22 features of `catch22`. Only the names differ: `catch22` uses those of the original C
library, and `c22` shorter ones.

```@example features
F = c22(X)
```

Each row is one feature, and each column describes one series. Select a feature by its name, here for the
first three series:

```@example features
F[:low_freq_power][1:3]
```

`getdescriptions` tells you what a feature measures:

```@example features
getdescriptions(c22[[:low_freq_power, :forecast_error]])
```

## Input data

For series of different lengths, pass a vector of series to `c22`. Use `ToolsArray` and `Obs`
to label the series. The labels stay on the columns of the result.

```@example features
xs = [X[1:40, 1], X[:, 2]]
G = c22(ToolsArray(xs, Obs([:short, :long])))
G[[:dfa, :rs_range], :]
```

The short series has too few samples for `:dfa`. `ismasked` tells you whether a `NaN` comes
from a failed calculation on finite input. `applymask` replaces each flagged `NaN` with the
value the original C library uses.

```@example features
ismasked(G[:dfa][1]), applymask(G)[:dfa][1]
```

- Check for constant series **before filtering** with `findall(allequal, eachcol(X))`.
  A constant series gives 22 `NaN`s. After a filter, rounding noise can give finite but meaningless features.
- A series with a `NaN` or `Inf` also gives 22 `NaN`s, but `ismasked` returns `false` for all 22 values.
  Fill gaps marked by `NaN` with [`impute`](@ref) first.
- In a series of fewer than about 80 samples, some of the features are `NaN`.
- `Catch22` uses the values in order and ignores the time axis. [Resample](interpolation.md) irregular
  series first, and compare only series with the same sampling rate.
- Each series in `xs` must have a single variable. To select one channel of each recording, use
  `c22([r[Var = At("CA1")] for r in recordings])`.
- `catch22` z-scores each series (subtracts its mean, and divides by its standard deviation), so its features
  do not depend on the mean or the scale of the series. If these matter, use `catch24`.
- If the values have units, remove the units with `ustripall(X)`. A time axis with units is accepted.

## Classification

The series of the two classes look alike, but two of the features are nearly enough to tell them apart:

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

A classifier learns from series of known class, and is tested on series that it has not seen. Here, every
second series is held out for the test, so each set has 25 series of either class. With your own data, make
sure that both sets contain every class.

The features have different scales, so z-score each one first: subtract its mean, and divide by its standard
deviation. Compute both from the training series only:

```@example features
train, test = 1:2:99, 2:2:100
scaling = fit(ZScore, F[:, train]; dims = 2)   # mean and sd per feature
Z = normalize(F, scaling)
all(isfinite, Z)
```

The last line checks for missing features. A single `NaN` among the training series, for example from one that
is too short, would make every distance below `NaN`, and the accuracy meaningless.

A nearest-centroid classifier is short enough to write out. It averages the features of the training series
in each class, and assigns a new series to the class with the closest average:

```@example features
using Statistics
members(c) = filter(i -> class[i] == c, train)
centers = Dict(c => mean(Z[:, members(c)]; dims = 2)
               for c in unique(class))
distance(z, c) = sum(abs2, z .- vec(centers[c]))
nearest(z) = argmin(c -> distance(z, c), keys(centers))
accuracy = mean(nearest(Z[:, i]) == class[i] for i in test)
```

The result is the fraction of the test series assigned to the right class. Guessing would give about 0.5.

For [MLJ.jl](https://github.com/JuliaAI/MLJ.jl), make a table with one row per series and one column
per feature. Convert the class labels to categories with `coerce`. Fit the logistic classifier on
the same training series as before.

```julia
import MLJ, MLJLinearModels
data = MLJ.table(permutedims(parent(Z)); names = getnames(F))
y = MLJ.coerce(class, MLJ.Multiclass)
model = MLJLinearModels.LogisticClassifier()
m = MLJ.machine(model, data, y)
MLJ.fit!(m; rows = train)
mean(MLJ.predict_mode(m; rows = test) .== y[test])
```

Here the classifier assigns 43 of the 50 test series to the right class.

## CatchaMouse16

Use `catchaMouse16` in the same way as `catch22`. The set `c16` uses short names.
Join `c22` and `c16` to compute all 38 features at once.

```@example features
using CatchaMouse16
both = (c22 + c16)(X)
size(both), count(isnan, both[:dfa_longscale_fit])
```

- In series of fewer than 200 samples, `:outlier_asymmetry` is `NaN`.
- Even at 1,001 samples, `:dfa_longscale_fit` gives `NaN` for one series here.
- `CatchaMouse16` has no equivalent of `ismasked` or `applymask`.

## PyHCTSA

Install `PyHCTSA` separately. On first load, version 0.2.0 also installs its own Python with about
870 MB of packages.

```julia
using Pkg
Pkg.add("PyHCTSA")
```

To compute only a few features, select them by name.

```julia
using PyHCTSA
hctsa[[:ac_1, :ac_2]](X)
```

- Some names contain a period, as in `hrv_classic.pnnrel025`.
- Each feature has one keyword, the name of its module. For example,
  `hctsa[findall(==(["distribution"]), getkeywords(hctsa))]` selects 370 features.
- A feature that fails gives `NaN`.
- In one timing test, the first call to `hctsa90` took about 40 s. Later calls took about 4 s
  per series of 500 samples.

## Parallel computation

By default, each set processes one series at a time. A [MoreMaps](../../MoreMaps/index.md) chart
lets you use several threads and print the progress. Threads work for all the sets on this page
except those of `PyHCTSA`.

```julia
using MoreMaps
F = c22(X; chart = Chart(Threaded(), LogLogger()))
```

**Using threads with `PyHCTSA` can crash Julia.** Start
[worker processes](../../MoreMaps/backends.md#Pmap) and pass
`chart = Chart(Pmap())` to the set.

## Saving features

Use [`jldsave`](../base/io.md#Spectra-and-several-arrays) to save the feature array and class labels
in one file. The array keeps the feature names and series labels.

```julia
using JLD2
jldsave("features.jld2"; F, class)
load("features.jld2", "F")
```

## Your own features

Any function that turns a series into one number can be a feature. A `Feature` is such a function with a
name, a description, and a list of keywords, such as `"spread"`. Add the standard deviation and the
largest step to `c22` with a `FeatureSet`.

```@example features
largest_step(x) = maximum(abs, diff(x))
sd = Feature(std, :sd, "Standard deviation", ["spread"])
max_step = Feature(largest_step, :max_step, "Largest step", ["jumps"])
own = c22 + FeatureSet([sd, max_step])
own(X)[[:sd, :max_step], 1:3]
```

[Building feature sets](featuresets.md) shows how to share a first step among features, choose
features by keyword, and compare channels.
