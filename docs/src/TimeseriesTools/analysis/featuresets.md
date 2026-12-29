```@meta
CurrentModule = TimeseriesTools
```

# Building feature sets

Let's build a [feature set](features.md) to pick out the frequencies in a recording.
We'll start with a few features of each channel, then add a measure of how closely the channels follow each other.

## A shared first step

We'll use four channels. The first two contain a noisy 9 Hz tone, the other two an 11 Hz tone.
In each pair, the second tone starts a quarter of a cycle ahead of the first.

```@example featuresets
using TimeseriesTools, TimeseriesFeatures, Random
Random.seed!(1)
t = 0:0.01:9.99    # seconds
tone(f, ϕ) = sin.(2π * f .* t .+ ϕ) .+ 0.5 .* randn(length(t))
x = [tone(9, 0) tone(9, π/2) tone(11, 0) tone(11, π/2)]
X = Timeseries(x, t, Var([:a, :b, :c, :d]))
samplingrate(X)
```

We'd like to know the height and frequency of the largest peak and the mean frequency weighted by power.
All three calculations start with a [power spectrum](spectra.md#Power-spectra).
Let's wrap this step in a `Feature` and try it on the first channel.

```@example featuresets
tag = ["spectrum"]
psd = Feature(x -> powerspectrum(x, 0.5), :psd, "Power spectrum", tag)
psd(X[:, 1])
```

Now we can give `psd` as the last argument of each `SuperFeature`.
The functions we pass as the first argument will receive the spectrum of a channel.

```@example featuresets
peak(S) = freqs(S)[argmax(parent(S))]
center(S) = sum(freqs(S) .* parent(S)) / sum(S)

own = FeatureSet([
    SuperFeature(peak, :peak_hz, "Peak frequency", tag, psd),
    SuperFeature(maximum, :height, "Peak height", tag, psd),
    SuperFeature(center, :mean_hz, "Mean frequency", tag, psd)
])
own(X)
```

The peak frequencies in the first row match the ones we put in.
Even though `psd` occurs three times, the set only computes one spectrum per channel.

To calculate just the peak frequencies, use a set with a single feature.

```@example featuresets
own[[:peak_hz]](X)
```

!!! info
    Notice the two pairs of brackets. `own[:peak_hz]` gives you a single feature.
    Calling that feature on the matrix `X` would pass plain vectors to `powerspectrum`, which needs the time axis.
    The set `own[[:peak_hz]]` keeps the time axis.

## Combining sets

Let's add the features we used for [classification](features.md#Classification) and the 16 features of `c16`.

```@example featuresets
using Catch22, CatchaMouse16
combined = own + c22 + c16
F = combined(X)
size(F)
```

To remove features use `\`. To find the features two sets have in common use `∩`.

```@example featuresets
remaining = combined \ c16
length(remaining), getnames(remaining ∩ own)
```

Both operations compare names. If two features have the same name, `∩` keeps the one on the left.
For `+`, the functions and any shared steps must also match or you'll get an `ArgumentError`.
In that case, rename one of the features.

## Choosing features

You can pass a vector of names to select features from the combined set.
Let's pick one from each of the three sets.

```@example featuresets
chosen = combined[[:peak_hz, :low_freq_power, :prediction_scale]]
chosen(X)
```

What if we want all the features related to forecasting?
Each feature can have a list of keywords. Here are the keywords used in `c22`.

```@example featuresets
sort(unique(vcat(getkeywords(c22)...)))
```

We can use `filter` to find the features with the keyword `"forecasting"`.

```@example featuresets
forecast = filter(f -> "forecasting" in getkeywords(f), combined)
getnames(forecast)
```

Since we've already computed all the features, we can get the corresponding rows with `F[getnames(forecast), :]`.

## Comparing channels

So far, we've calculated each feature on one channel at a time.
A `PairwiseFeature` takes two channels and gives us a number for each pair.
Let's look at the Pearson correlations.

```@example featuresets
Pearson(X)
```

The correlation between `:a` and `:b` is almost zero, even though the tones have the same frequency.
Remember how we started the tones a quarter of a cycle apart?

To measure how constant the phase difference is, we can use the *phase-locking value*.
We'll [filter](filtering.md#Analytic-signal) the channels first to isolate the tones.

```@example featuresets
using DSP
P = PLV_Analytic_Phase(bandpass(X, [8, 12]))   # 8 to 12 Hz
P[1, 2]
```

Now we get a value close to 1. Let's plot all the pairs.

```@example featuresets
using CairoMakie
ticks = (1:4, string.(lookup(X, Var)))
fig = Figure(size = (440, 360))
ax = Axis(fig[1, 1]; xticks = ticks, yticks = ticks,
          xlabel = "Channel", ylabel = "Channel", yreversed = true)
h = heatmap!(ax, parent(P); colorrange = (0, 1))
Colorbar(fig[1, 2], h; label = "Phase-locking value")
fig
```

The two yellow squares correspond to our 9 Hz and 11 Hz pairs.

### A custom pairwise feature

To make your own pairwise feature, supply a function of two series.
Let's find the largest difference between each pair of channels.
As before, we can put several features in a set and look up the results by name.

```@example featuresets
gap(x, y) = maximum(abs, x .- y)
largest = PairwiseFeature(gap, :gap, "Largest difference", ["distance"])
measures = FeatureSet([Pearson, Covariance, largest])
M = measures(X)
M[:gap]
```

Keep pairwise features in their own set. If you mix them with ordinary features, each channel is compared with itself and you only get the diagonal.

## Built-in features

[TimeseriesFeatures](https://github.com/brendanjohnharris/TimeseriesFeatures.jl) includes the following features.
Load the package in the last column with `using`. If you're using TimeseriesTools, `StatsBase` is already loaded.

| Feature | Measure | Package |
|:---|:---|:---|
| `Identity` | Original series | |
| `Pearson` | Linear correlation | |
| `Covariance` | Sample covariance | |
| `PLV`, `PPC` | Phase-locking value and pairwise phase consistency for angles in radians | |
| `AC`, `Partial_AC` | [Autocorrelation](stats.md#Autocorrelation) and partial autocorrelation at lags of 1 to 40 samples | `StatsBase` |
| `CR_RAD`, `CR_RAD_raw` | Rescaled auto-density of distances from the median or of the original values | `StatsBase` |
| `BandPower` | Power in each frequency band | `DSP` |
| `Analytic_Signal`, `Analytic_Amplitude`, `Analytic_Phase` | [Analytic signal](filtering.md#Analytic-signal), its magnitude and its phase in radians | `DSP` |
| `PLV_Analytic_Phase`, `PPC_Analytic_Phase` | `PLV` and `PPC` of the analytic phases | `DSP` |
| `MI_Kraskov_NN_20` | Mutual information estimated with 20 nearest neighbors | `Associations` |

`Identity` and the three `Analytic_` features return series.
Call them on a single channel or use them as the first step of a `SuperFeature`.
On a matrix, a direct call keeps only the first sample of each channel.

`CR_RAD` estimates the distance to criticality with a delay of one sample.
Use `RAD(x, τ)` to choose another delay.

For `BandPower` give the band edges in cycles per sample (the default `fs = 1`) or pass the sampling rate to use hertz.
Let's compute the power on either side of 10 Hz together with the autocorrelations at lags one and two.

```@example featuresets
bands = BandPower([8, 10, 12]; fs = samplingrate(X))
(bands + AC[1:2])(X)
```

## Results as a table

If you need a table with one row per channel, transpose `F` and use the feature names for the columns.
We'll put the channel labels in the first column.

```julia
using DataFrames
df = DataFrame(permutedims(parent(F)), collect(getnames(F)))
insertcols!(df, 1, :channel => collect(lookup(F, Var)))
df[:, 1:4]
```
