```@meta
CurrentModule = TimeseriesTools
```

# Feature extraction

A feature summarizes a time series by one number, such as its variance or its dominant frequency.
A set of features turns each series, whatever its length, into a short vector. Most methods for
classification, clustering, and regression take such vectors as input.

Four packages compute features from the arrays of `TimeseriesTools`:

| Package | Exports | Contents |
|---|---|---|
| [Catch22.jl](https://github.com/brendanjohnharris/Catch22.jl) | `catch22`, `catch24` | 22 general-purpose features that [did well in many classification problems](https://doi.org/10.1007/s10618-019-00647-x). `catch24` adds the mean and the standard deviation |
| [CatchaMouse16.jl](https://github.com/brendanjohnharris/CatchaMouse16.jl) | `catchaMouse16` | 16 features selected for fMRI recordings |
| [PyHCTSA.jl](https://github.com/brendanjohnharris/PyHCTSA.jl) | `hctsa`, `hctsa90` | The `hctsa` library, from which the two sets above were selected: 6406 features, or 5124 without the slowest ones. The computations run in Python |
| [TimeseriesFeatures.jl](https://github.com/brendanjohnharris/TimeseriesFeatures.jl) | `Feature`, `FeatureSet` | The types behind the other three, for defining your own features |

The examples below use Catch22.jl:

```julia
using Pkg
Pkg.add("Catch22")
```

## Computing features

The example data are 100 series of 10 s each. Half of them contain a weak 2 Hz rhythm, and the
other half are only noise.

```@example features
using TimeseriesTools, Catch22, Random
Random.seed!(1)
t = 0:0.01:10
class = repeat(["rhythm", "noise"], inner = 50)
rhythm() = 0.4 .* sin.(2π .* (2 .* t .+ rand()))    # random phase
x = [randn(length(t)) .+ (c == "rhythm" ? rhythm() : 0) for c in class]
X = Timeseries(stack(x), t, Obs(1:100))             # one series per column
size(X)
```

`catch22` names its features as the original C library does. `c22` contains the same features
under shorter names:

```@example features
F = c22(X)
```

Each row is one feature, and each column describes one series. Select features by name, and look
up what they measure with `getdescriptions`:

```@example features
F[:low_freq_power][1:3]
```

```@example features
getdescriptions(c22[[:low_freq_power, :forecast_error]])
```

The two classes look alike as time series, but these two features nearly separate them:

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

## Classification

A classifier is fitted to series of known class and tested on series it has not seen. Here,
every second series is held out for testing. The features have different scales, so each is
z-scored first, using the mean and standard deviation of the training series only:

```@example features
train, test = 1:2:99, 2:2:100
Z = normalize(F, fit(ZScore, F[:, train]; dims = 2))
nothing # hide
```

A nearest-centroid classifier is simple enough to write out. It averages the feature vectors
of the training series in each class, and assigns a new series to the class with the closest average:

```@example features
using Statistics
average(c) = mean(Z[:, train[class[train] .== c]]; dims = 2)
centers = Dict(c => average(c) for c in unique(class))
nearest(z) = argmin(c -> sum(abs2, z .- vec(centers[c])), keys(centers))
accuracy = mean(nearest(Z[:, i]) == class[i] for i in test)
```

Guessing would give an accuracy of about 0.5. For classifiers from other packages, such as
[MLJ.jl](https://github.com/JuliaAI/MLJ.jl), `permutedims(parent(Z))` is an ordinary matrix with
one row per series and one column per feature.

## Input data

- The features use the values in order and ignore the time axis. [Resample](interpolation.md)
  irregular series first, and compare only series with the same sampling rate.
- `catch22` z-scores each series, so the features do not depend on its mean or scale. Use
  `catch24` when these matter.
- A series that is constant or contains a `NaN` gives `NaN` for all 22 features. Fill gaps with
  [`impute`](@ref) first.
- Remove units from the values with `ustripall(X)`. A time axis with units is accepted.

## Parallel computation

The series are processed one after another by default. The `chart` keyword takes a
[MoreMaps](../../MoreMaps/index.md) chart, which sets how they run in parallel and how progress
is reported:

```julia
using MoreMaps
F = c22(X; chart = Chart(Threaded(), LogLogger()))
```

## Your own features

A `Feature` is a function with a name, a description, and keywords. A `FeatureSet` holds several
features, and `+` joins two sets:

```@example features
sd = Feature(std, :sd, "Standard deviation", ["spread"])
largest_step(x) = maximum(abs, diff(x))
step = Feature(largest_step, :max_step, "Largest step", ["jumps"])
own = c22 + FeatureSet([sd, step])
own(X)[[:sd, :max_step], 1:3]
```
