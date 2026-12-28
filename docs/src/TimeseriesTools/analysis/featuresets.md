```@meta
CurrentModule = TimeseriesTools
```

# Building feature sets

You can add your own measures to the sets from [Feature extraction](features.md).
Here, three features share one power spectrum, and a separate set compares pairs of channels.

## A shared first step

The four channels below contain noisy tones at 9 or 11 Hz. At each frequency, the two tones
start a quarter of a cycle apart.

```@example featuresets
using TimeseriesTools, TimeseriesFeatures, Random
Random.seed!(1)
t = 0:0.01:9.99    # seconds
tone(f, ϕ) = sin.(2π * f .* t .+ ϕ) .+ 0.5 .* randn(length(t))
x = [tone(9, 0) tone(9, π/2) tone(11, 0) tone(11, π/2)]
X = Timeseries(x, t, Var([:a, :b, :c, :d]))
samplingrate(X)
```

To find the frequency and height of the highest peak, start with a
[power spectrum](spectra.md#Power-spectra). The same spectrum gives the mean frequency, with
each frequency weighted by its power. Pass the shared step as the last argument of each
`SuperFeature`.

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

The set passes each channel to `psd` with its time axis. All three features use the same
spectrum, so `psd` runs once per channel. To compute only the peak frequency, keep a set of
one feature.

```@example featuresets
own[[:peak_hz]](X)
```

- `own[:peak_hz]` returns a single feature. Calling that feature on `X` fails because
  `powerspectrum` receives plain vectors without a time axis.
- `freqs(S)` gives the frequencies in Hz for times in seconds. `parent(S)` gives the power
  at each frequency.

## Combining sets

Join sets with `+` to compute all their features in one call. The result has one row per feature
and one column per channel.

```@example featuresets
using Catch22, CatchaMouse16
combined = own + c22 + c16
F = combined(X)
size(F)
```

Use `\` to remove features and `∩` to keep the features common to two sets. Both operations
compare names.

```@example featuresets
remaining = combined \ c16
length(remaining), getnames(remaining ∩ own)
```

- If two features share a name, `+` keeps the first when their functions and first steps are
  identical. If the functions or first steps differ, `+` throws an `ArgumentError`. Rename one feature.
- If two features have the same name but different functions, `∩` keeps the one on the left.

## Choosing features

Use `getnames` to find the names in a set. Select a few with a vector of symbols, here one
from each set.

```@example featuresets
chosen = combined[[:peak_hz, :low_freq_power, :prediction_scale]]
chosen(X)
```

Each feature can have several keywords. `getkeywords` gives one list per feature.
Join the lists and remove repeats to see all the keywords in `c22`.

```@example featuresets
sort(unique(vcat(getkeywords(c22)...)))
```

Use `filter` to keep the features with a given keyword.

```@example featuresets
forecast = filter(f -> "forecasting" in getkeywords(f), combined)
getnames(forecast)
```

- All 16 features of `c16` have a single keyword, `"fMRI"`.
- The three features in `own` have the keyword `"spectrum"`.
- If you already have the results, select the same rows with `F[getnames(forecast), :]`.

## Comparing channels

A pairwise feature takes two channels and returns one number. For example, `Pearson` measures
the linear correlation between channels. On the whole series, `Pearson(X)` gives a matrix with
one row and one column per channel.

```@example featuresets
Pearson(X)
```

To compare the channels by their largest difference at any time, give `PairwiseFeature` a
function of two series. Combine several measures in a `FeatureSet` and select a matrix by name.

```@example featuresets
gap(x, y) = maximum(abs, x .- y)
largest = PairwiseFeature(gap, :gap, "Largest difference", ["distance"])
measures = FeatureSet([Pearson, Covariance, largest])
M = measures(X)
M[:gap]
```

Channels `:a` and `:b` have nearly zero correlation, yet their tones stay a quarter cycle apart.
The *phase-locking value* is close to 1 when the phase difference stays nearly constant.
[Filter](filtering.md#Analytic-signal) the channels first to isolate the oscillations.

```@example featuresets
using DSP
P = PLV_Analytic_Phase(bandpass(X, [8, 12]))   # 8 to 12 Hz
P[1, 2]
```

A heatmap shows which pairs of channels keep a nearly constant phase difference.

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

The upper left square shows phase locking between `:a` and `:b` at 9 Hz. The lower right square
shows the same for `:c` and `:d` at 11 Hz.

- Keep pairwise features in a separate set. Mixing them with ordinary features compares
  each channel with itself and gives only the diagonal of each matrix.

## Built-in features

`TimeseriesFeatures` supplies the following measures. The last column gives the extra package
to load with `using`. If you use `TimeseriesTools`, Julia has already loaded `StatsBase`.

| Feature | What it measures | Package to load |
|:---|:---|:---|
| `Identity` | Original series, unchanged | none |
| `Pearson` | Linear correlation between channels | none |
| `Covariance` | Sample covariance between channels | none |
| `PLV` | Phase locking between two series of angles in radians | none |
| `PPC` | Agreement of phase differences across pairs of times | none |
| `AC` | [Autocorrelation](stats.md#Autocorrelation) at delays of 1 to 40 samples | `StatsBase` |
| `Partial_AC` | Correlation at those delays after accounting for intervening samples | `StatsBase` |
| `CR_RAD` | Distance to criticality, from the rescaled auto-density of distances from the median | `StatsBase` |
| `CR_RAD_raw` | The same, from the original values | `StatsBase` |
| `BandPower` | Power in each of several frequency bands | `DSP` |
| `Analytic_Signal` | [Analytic signal](filtering.md#Analytic-signal) at each sample | `DSP` |
| `Analytic_Amplitude` | Amplitude of the analytic signal | `DSP` |
| `Analytic_Phase` | Phase of the analytic signal in radians | `DSP` |
| `PLV_Analytic_Phase` | `PLV` of the analytic phases of two channels | `DSP` |
| `PPC_Analytic_Phase` | `PPC` of the analytic phases of two channels | `DSP` |
| `MI_Kraskov_NN_20` | Mutual information between channels, from 20 nearest neighbors | `Associations` |

For example, give `BandPower` the band edges in Hz and the sampling rate. Add `AC[1:2]` for the
correlations of each channel with copies delayed by one and two samples.

```@example featuresets
bands = BandPower([8, 10, 12]; fs = samplingrate(X))
(bands + AC[1:2])(X)
```

- With the default `fs = 1`, `BandPower` reads the edges in cycles per sample.
- `Identity`, `Analytic_Signal`, `Analytic_Amplitude`, and `Analytic_Phase` return series.
  Use any of these as the first step of a `SuperFeature` to get one number per channel.
- Called directly on a matrix, these four features keep only the first sample of each channel. Call them on
  one channel at a time.
- `CR_RAD` estimates how far a system is from a critical point, at which its dynamics change abruptly. The
  estimate is insensitive to uncertainty in the noise strength. `CR_RAD` uses a delay of one sample.
  For another delay `τ`, use the function `RAD(x, τ)`.
- Mutual information measures how much knowing one channel reduces uncertainty about another channel.

## Results as a table

For packages that take one row per channel, transpose the values of `F` and use the feature
names as column names. Add the channel labels as the first column.

```julia
using DataFrames
df = DataFrame(permutedims(parent(F)), collect(getnames(F)))
insertcols!(df, 1, :channel => collect(lookup(F, Var)))
df[:, 1:4]
```
