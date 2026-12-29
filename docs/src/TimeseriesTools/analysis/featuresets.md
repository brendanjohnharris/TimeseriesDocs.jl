```@meta
CurrentModule = TimeseriesTools
```

# Building feature sets

## A shared first step

A `SuperFeature` applies a feature to the result of another feature. For example,
the peak frequency, peak height, and power-weighted mean frequency all depend on
the same [power spectrum](spectra.md#Power-spectra).

We simulate four channels, two at 9 Hz and two at 11 Hz. Within each pair the
oscillations differ in phase by a quarter cycle.

```@example featuresets
using TimeseriesTools, TimeseriesFeatures, Random
Random.seed!(1)
t = 0:0.01:9.99    # seconds
tone(f, ϕ) = sin.(2π * f .* t .+ ϕ) .+ 0.5 .* randn(length(t))
x = [tone(9, 0) tone(9, π/2) tone(11, 0) tone(11, π/2)]
X = Timeseries(x, t, Var([:a, :b, :c, :d]))
samplingrate(X)
```

Pass the spectrum calculation `psd` as the last argument of each `SuperFeature`.
The set passes each channel with its time axis to `psd` once and reuses the spectrum
for all three features.

```@example featuresets
tag = ["spectrum"]
psd = Feature(x -> powerspectrum(x, 0.5), :psd, "Power spectrum", tag)
peak(S) = freqs(S)[argmax(parent(S))]
center(S) = sum(freqs(S) .* parent(S)) / sum(S)

own = FeatureSet([
    SuperFeature(peak, :peak_hz, "Peak frequency", tag, psd),
    SuperFeature(maximum, :height, "Peak height", tag, psd),
    SuperFeature(center, :mean_hz, "Mean frequency", tag, psd)
])
own(X)
```

To compute only the peak frequency, index `own` with a vector of names. The result
is a set of one feature, so `powerspectrum` still receives a time series.

```@example featuresets
own[[:peak_hz]](X)
```

`own[:peak_hz](X)` fails because the single feature passes plain vectors to
`powerspectrum`, losing the time axis.

## Combining sets

Use `+` to add the features from [`c22` and `c16`](features.md) to `own`.
The result has one row per feature and one column per channel.

```@example featuresets
using Catch22, CatchaMouse16
combined = own + c22 + c16
F = combined(X)
size(F)
```

If two features share a name, `+` keeps the first only if the functions and their
shared steps are identical. Otherwise, rename one feature to avoid an `ArgumentError`.

Set difference (`\`) and intersection (`∩`) compare names alone.
For a common name, `∩` keeps the feature on the left.

```@example featuresets
remaining = combined \ c16
length(remaining), getnames(remaining ∩ own)
```

## Choosing features

`getnames(combined)` lists the names available for indexing.

```@example featuresets
chosen = combined[[:peak_hz, :low_freq_power, :prediction_scale]]
chosen(X)
```

`getkeywords` returns one list per feature. Here we list all the keywords in `c22`
and select features tagged `"forecasting"` from `combined`.

```@example featuresets
sort(unique(vcat(getkeywords(c22)...)))
```

```@example featuresets
forecast = filter(f -> "forecasting" in getkeywords(f), combined)
getnames(forecast)
```

If the features have already been computed, select the corresponding rows with
`F[getnames(forecast), :]`.

## Comparing channels

`Pearson(X)` gives a matrix of correlations between all pairs of channels.

```@example featuresets
Pearson(X)
```

To compare channels by their largest absolute difference, pass a function of two
series to `PairwiseFeature`. Keep pairwise features in a separate set, since mixing
the two kinds of features gives only the diagonal of each matrix.

```@example featuresets
gap(x, y) = maximum(abs, x .- y)
largest = PairwiseFeature(gap, :gap, "Largest difference", ["distance"])
measures = FeatureSet([Pearson, Covariance, largest])
M = measures(X)
M[:gap]
```

The 9 Hz signals (`:a` and `:b`) are nearly uncorrelated despite their fixed phase
difference. To measure phase locking, [filter](filtering.md#Analytic-signal) each
channel and compute the phase-locking value (PLV) of each pair. A constant phase
difference gives a PLV of 1.

```@example featuresets
using DSP
P = PLV_Analytic_Phase(bandpass(X, [8, 12]))   # 8 to 12 Hz
P[1, 2]
```

The two blocks along the diagonal identify the pairs oscillating at 9 Hz (`:a`, `:b`)
and 11 Hz (`:c`, `:d`).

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

## Built-in features

`TimeseriesTools` already loads `StatsBase`.

| Feature | What it measures | Package to load |
|:---|:---|:---|
| `Identity` | Original series, unchanged | none |
| `Pearson` | Linear correlation between channels | none |
| `Covariance` | Sample covariance between channels | none |
| `PLV` | Phase locking between two series of angles in radians | none |
| `PPC` | Pairwise phase consistency across samples | none |
| `AC` | [Autocorrelation](stats.md#Autocorrelation) at delays of 1 to 40 samples | `StatsBase` |
| `Partial_AC` | Correlation at those delays after accounting for intervening samples | `StatsBase` |
| `CR_RAD` | Rescaled auto-density of absolute deviations from the median, to estimate distance to criticality | `StatsBase` |
| `CR_RAD_raw` | Rescaled auto-density of the original values | `StatsBase` |
| `BandPower` | Power in each of several frequency bands | `DSP` |
| `Analytic_Signal` | [Analytic signal](filtering.md#Analytic-signal) at each sample | `DSP` |
| `Analytic_Amplitude` | Amplitude of the analytic signal | `DSP` |
| `Analytic_Phase` | Phase of the analytic signal in radians | `DSP` |
| `PLV_Analytic_Phase` | `PLV` of the analytic phases of two channels | `DSP` |
| `PPC_Analytic_Phase` | `PPC` of the analytic phases of two channels | `DSP` |
| `MI_Kraskov_NN_20` | Mutual information between channels, from 20 nearest neighbors | `Associations` |

`BandPower` takes band edges in the units of the sampling rate `fs` (cycles per sample
by default, `fs = 1`). Here we combine the power in two bands, 8 to 10 Hz and 10 to
12 Hz, with autocorrelations at lags of one and two samples.

```@example featuresets
bands = BandPower([8, 10, 12]; fs = samplingrate(X))
(bands + AC[1:2])(X)
```

`Identity`, `Analytic_Signal`, `Analytic_Amplitude`, and `Analytic_Phase` return series.
Apply each to one channel at a time or use the result as the first step of a
`SuperFeature`. Calling any of the four directly on a matrix returns only the first
sample per channel.

`CR_RAD` uses a delay of one sample. Use `RAD(x, τ)` for another delay.

## Results as a table

To make a data frame with one row per channel, transpose the feature values and
use the names from `getnames(F)` as column names.

```julia
using DataFrames
df = DataFrame(permutedims(parent(F)), collect(getnames(F)))
insertcols!(df, 1, :channel => collect(lookup(F, Var)))
df[:, 1:4]
```
