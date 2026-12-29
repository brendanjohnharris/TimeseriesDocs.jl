```@meta
CurrentModule = TimeseriesTools
```

# Feature extraction

A *feature* describes a time series with a single number, e.g. its total power in the lowest fifth of frequencies.
Here we'll use a set of features to separate recordings with a faint rhythm from recordings of noise alone.

Install [Catch22](https://github.com/brendanjohnharris/Catch22.jl) and [CatchaMouse16](https://github.com/brendanjohnharris/CatchaMouse16.jl) for two sets of features from the *hctsa* library.

```julia
using Pkg
Pkg.add(["Catch22", "CatchaMouse16"])
```

## Computing features

Let's put one recording in each column of `X`.
The first 50 contain a 2 Hz tone and the rest are just noise.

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

To calculate the [22 features of Catch22](https://doi.org/10.1007/s10618-019-00647-x) we can call `catch22(X)` or `c22(X)`.
We'll use `c22` for the shorter feature names.

```@example features
F = c22(X)
F[1:3, 1:3]
```

In the resulting `FeatureArray`, the feature names have taken the place of the time axis.
Let's look at the low-frequency power of the first three recordings.

```@example features
F[:low_freq_power][1:3]
```

You can look up a description of any features you're interested in with `getdescriptions`.

```@example features
getdescriptions(c22[[:low_freq_power, :forecast_error]])
```

## Classification

Let's plot these two features against each other.
Each dot on the right represents one recording.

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

It's hard to see the rhythm in the lower trace on the left.
In the scatter plot, recordings with the rhythm tend to have more low-frequency power and a smaller forecast error.

How well can we distinguish the two classes using all 22 features?
We'll use every other recording for training and set the remaining 50 aside for testing.

The features have different scales, so we'll [standardize](../../Normalization/index.md) each row of `F`.
Estimate the mean and standard deviation on the training data only, then use them to transform both sets.

```@example features
train, test = 1:2:99, 2:2:100
scaling = fit(ZScore, F[:, train]; dims = 2)   # mean and sd per feature
Z = normalize(F, scaling)
all(isfinite, Z)
```

Check that the last line returns `true`. Even one `NaN` can make the distances we need for classification undefined.

Let's find the center of each class by averaging the feature vectors of its training examples.
For each test recording we'll pick the class whose center is closer.

```@example features
using Statistics
members(c) = filter(i -> class[i] == c, train)
centers = Dict(c => mean(Z[:, members(c)]; dims = 2)
               for c in unique(class))
distance(z, c) = sum(abs2, z .- vec(centers[c]))
nearest(z) = argmin(c -> distance(z, c), keys(centers))
accuracy = mean(nearest(Z[:, i]) == class[i] for i in test)
```

We classified 47 of the 50 test recordings correctly.

### Using MLJ

To try a logistic classifier in [MLJ](https://github.com/JuliaAI/MLJ.jl), transpose the array so that each recording occupies one row.
We can use the same training and test sets as before.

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
[Resample](interpolation.md) irregular series to a common sampling rate first.
For values with units, use `ustripall(X)`. Units on the time axis are fine.

Each series is standardized before the features are computed.
If you want the original mean and standard deviation as features too, use `catch24`.

### Series of different lengths

You can pass a vector of single-variable series to `c22`.
Let's shorten one recording to 40 samples and label the two recordings so we can tell them apart in the output.

```@example features
xs = [X[1:40, 1], X[:, 2]]
G = c22(ToolsArray(xs, Obs([:short, :long])))
G[[:dfa, :rs_range], :]
```

Notice the `NaN` in the first row. With fewer than about 80 samples, `:dfa` can fail.
`ismasked` tells you whether the C library would have substituted a value for that `NaN`.
You can make the same substitution with `applymask`.

```@example features
ismasked(G[:dfa][1]), applymask(G)[:dfa][1]
```

A constant series or one containing `NaN` or `Inf` gives 22 `NaN`s.
In the case of nonfinite inputs none of them are marked by `ismasked`.
Check for constant series with `findall(allequal, eachcol(X))` before filtering and [fill gaps](interpolation.md#Missing-values) before computing features.

## CatchaMouse16

`catchaMouse16` provides 16 features selected for fMRI recordings.
As with `catch22`, there's a version with short names, `c16`.
You can combine the sets with `+`.

```@example features
using CatchaMouse16
both = (c22 + c16)(X)
size(both), count(isnan, both[:dfa_longscale_fit])
```

One of the recordings gives a `NaN` for `:dfa_longscale_fit` even with 1001 samples.
For recordings shorter than 200 samples, watch out for `NaN`s in `:outlier_asymmetry` too.
CatchaMouse16 doesn't flag these values.

## PyHCTSA

For the full library, install [PyHCTSA](https://github.com/brendanjohnharris/PyHCTSA.jl).
The first time you load the package, it installs a Python environment.

```julia
using Pkg
Pkg.add("PyHCTSA")
```

`hctsa` contains 6406 features. You can select just a few by name.

```julia
using PyHCTSA
hctsa[[:ac_1, :ac_2]](X)
```

`hctsa90` omits the slowest operations, leaving 5124 features.
You can also [select features by keyword](featuresets.md#Choosing-features) using their Python module name.
Failed calculations give `NaN`.

## Parallel computation

By default, the recordings are processed one at a time.
To run `c22` or `c16` on several threads and see the progress, use a [MoreMaps chart](../../MoreMaps/index.md).

```julia
using MoreMaps
F = c22(X; chart = Chart(Threaded(), LogLogger()))
```

!!! warning
    Using threads with PyHCTSA can crash Julia.
    For parallel execution, load the packages on [worker processes](../../MoreMaps/backends.md#Pmap) and use `chart = Chart(Pmap())`.

## Saving features

You can [save the features and class labels](../base/io.md#Spectra-and-several-arrays) together.
Let's check the feature names and recording labels after loading the file.

```@example features
using JLD2
path = joinpath(mktempdir(), "features.jld2")
jldsave(path; F, class)
dims(load(path, "F")) == dims(F)
```

## Your own features

To add a feature, give `Feature` a function that takes one series and returns a number.
Here we'll add the standard deviation and the largest step between successive samples.

```@example features
largest_step(x) = maximum(abs, diff(x))
sd = Feature(std, :sd, "Standard deviation", ["spread"])
max_step = Feature(largest_step, :max_step, "Largest step", ["jumps"])
own = c22 + FeatureSet([sd, max_step])
own(X)[[:sd, :max_step], 1:3]
```

In [Building feature sets](featuresets.md) we'll see how to share a calculation between features and how to compare pairs of channels.
