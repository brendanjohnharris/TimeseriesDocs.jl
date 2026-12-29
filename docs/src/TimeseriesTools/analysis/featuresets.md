```@meta
CurrentModule = TimeseriesTools
```

# Building feature sets

The frequency and height of a spectral peak both depend on the same [power spectrum](spectra.md#Power-spectra).
A [feature set](features.md) can compute the spectrum once per channel and use the result for both measurements.

## A shared first step

The first two channels contain a 9 Hz oscillation in noise, the other two an 11 Hz oscillation.
In each pair, the second oscillation starts a quarter of a cycle ahead of the first.

```@example featuresets
using TimeseriesTools, TimeseriesFeatures, Random
Random.seed!(1)
t = 0:0.01:9.99    # seconds
tone(f, ϕ) = sin.(2π * f .* t .+ ϕ) .+ 0.5 .* randn(length(t))
x = [tone(9, 0) tone(9, π/2) tone(11, 0) tone(11, π/2)]
X = Timeseries(x, t, Var([:a, :b, :c, :d]))
samplingrate(X)
```

Define the shared step as a `Feature`. Here `psd` computes the spectrum at intervals of 0.5 Hz for the first channel.

```@example featuresets
tag = ["spectrum"]
psd = Feature(x -> powerspectrum(x, 0.5), :psd, "Power spectrum", tag)
psd(X[:, 1])
```

Pass `psd` as the last argument to each `SuperFeature`.
The function in the first argument receives the spectrum, with frequencies in `freqs(S)` and power densities in `parent(S)`.
Along with the frequency and height of the largest peak, we compute the mean frequency weighted by power.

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

The first row recovers the two frequencies in the simulated recording.
To compute only this row, index `own` with a vector of names.

```@example featuresets
own[[:peak_hz]](X)
```

`own[[:peak_hz]]` is a set with one feature. It passes each channel to `powerspectrum` with its sample times.
`own[:peak_hz]` is a single feature. Calling that feature on the matrix `X` fails because `powerspectrum` receives plain vectors without sample times.

## Combining sets

Use `+` to add the features of [`c22` and `c16`](features.md) to the three spectral features.

```@example featuresets
using Catch22, CatchaMouse16
combined = own + c22 + c16
F = combined(X)
size(F)
```

The result has one row per feature and one column per channel.
If two features share a name, `+` keeps the first when the functions and any shared steps are identical.
Otherwise, rename one of the features to avoid an `ArgumentError`.

Use `\` to remove features and `∩` to find the features common to two sets.

```@example featuresets
remaining = combined \ c16
length(remaining), getnames(remaining ∩ own)
```

Both operations compare names alone. For a shared name, `∩` keeps the feature on the left.

## Choosing features

`getnames(combined)` lists the available features. A vector of three names selects one feature from each set.

```@example featuresets
chosen = combined[[:peak_hz, :low_freq_power, :prediction_scale]]
chosen(X)
```

Each feature can have several keywords. To list all the keywords in `c22`, combine the lists returned by `getkeywords`.

```@example featuresets
sort(unique(vcat(getkeywords(c22)...)))
```

Use `filter` to select features tagged `"forecasting"` from the combined set.

```@example featuresets
forecast = filter(f -> "forecasting" in getkeywords(f), combined)
getnames(forecast)
```

If you have already computed all the features, `F[getnames(forecast), :]` selects the corresponding rows.

## Comparing channels

A `PairwiseFeature` takes two series and returns a value for each pair of channels.
For example, `Pearson(X)` gives the matrix of correlations.

```@example featuresets
Pearson(X)
```

The correlation between `:a` and `:b` is close to zero, since the two 9 Hz oscillations differ in phase by a quarter cycle.
The *phase-locking value* (PLV) measures how constant this phase difference is.
A fixed difference gives a PLV of 1.

[Filter](filtering.md#Analytic-signal) the channels between 8 and 12 Hz before estimating their phases.

```@example featuresets
using DSP
P = PLV_Analytic_Phase(bandpass(X, [8, 12]))   # 8 to 12 Hz
P[1, 2]
```

The PLV for `:a` and `:b` is about 0.97. A heatmap of `P` shows the phase locking across all pairs.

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

The two yellow blocks along the diagonal correspond to the pairs oscillating at 9 Hz (`:a`, `:b`) and 11 Hz (`:c`, `:d`).

### A custom pairwise feature

To compare channels by their largest absolute difference, pass a function of two series to `PairwiseFeature`.
As for single channels, index the result by feature name to select the values of one calculation.

```@example featuresets
gap(x, y) = maximum(abs, x .- y)
largest = PairwiseFeature(gap, :gap, "Largest difference", ["distance"])
measures = FeatureSet([Pearson, Covariance, largest])
M = measures(X)
M[:gap]
```

Keep pairwise features in a separate set.
If you combine them with single-channel features, each channel is compared only with itself, giving the diagonal of each matrix.

## Built-in features

[TimeseriesFeatures](https://github.com/brendanjohnharris/TimeseriesFeatures.jl) provides the following features.
Load the package in the last column with `using`. `TimeseriesTools` already loads `StatsBase`.

| Feature | Measure | Package to load |
|:---|:---|:---|
| `Identity` | Original series | |
| `Pearson` | Linear correlation between channels | |
| `Covariance` | Sample covariance between channels | |
| `PLV`, `PPC` | Phase-locking value and pairwise phase consistency for angles in radians | |
| `AC`, `Partial_AC` | [Autocorrelation](stats.md#Autocorrelation) and partial autocorrelation at lags of 1 to 40 samples | `StatsBase` |
| `CR_RAD`, `CR_RAD_raw` | Rescaled auto-density of absolute deviations from the median or of the original values | `StatsBase` |
| `BandPower` | Power in each frequency band | `DSP` |
| `Analytic_Signal`, `Analytic_Amplitude`, `Analytic_Phase` | [Analytic signal](filtering.md#Analytic-signal), its amplitude and its phase in radians | `DSP` |
| `PLV_Analytic_Phase`, `PPC_Analytic_Phase` | `PLV` and `PPC` of the analytic phases | `DSP` |
| `MI_Kraskov_NN_20` | Mutual information between channels estimated with 20 nearest neighbors | `Associations` |

`Identity` and the three `Analytic_` features return series.
Apply each to a single channel, or pass the feature itself as the last argument of a `SuperFeature`.
A direct call on a matrix returns only the first sample of each channel.

`CR_RAD` estimates the distance to criticality using a delay of one sample. Use `RAD(x, τ)` for a different delay.

`BandPower` takes band edges in cycles per sample by default (`fs = 1`).
To use hertz, pass the sampling rate in hertz.
Here we combine power in two bands with autocorrelations at lags of one and two samples.

```@example featuresets
bands = BandPower([8, 10, 12]; fs = samplingrate(X))
(bands + AC[1:2])(X)
```

The first pair has more power in the 8 to 10 Hz band and the second pair in the 10 to 12 Hz band.
A frequency on a shared edge contributes only to the upper band.

## Results as a table

For a data frame with one row per channel, transpose the feature values and use `getnames(F)` for the column names.
The channel labels in `lookup(F, Var)` form the first column.

```julia
using DataFrames
df = DataFrame(permutedims(parent(F)), collect(getnames(F)))
insertcols!(df, 1, :channel => collect(lookup(F, Var)))
df[:, 1:4]
```
