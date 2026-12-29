```@meta
CurrentModule = TimeseriesTools
```

# Spectra and spectrograms

## Power spectra

[`powerspectrum`](@ref) estimates the power spectral density of a regularly sampled time series by
Welch's method. Here we resolve a 5 Hz oscillation in noise, with frequencies spaced 0.1 Hz apart.

```@example spec
using TimeseriesTools, Random, Statistics
Random.seed!(0)
t = 0.0:0.001:9.999   # 10 s at 1 kHz
x = Timeseries(sin.(2π * 5 .* t) .+ 0.2randn(length(t)), t)
S = powerspectrum(x, 0.1)
```

The [spectrum](../base/spectra.md) has a frequency axis in place of the time axis, running from
zero to half the sampling rate (500 Hz). `spectrum` is an alias for `powerspectrum`.

## Frequency resolution

The second argument, `f_min`, sets the segment length. Each segment has `samplingrate(x) / f_min`
samples, rounded up to an even number, so the frequency spacing can be slightly finer than `f_min`.

```@example spec
freqs(S)[2] - freqs(S)[1]      # equal to f_min
```

Welch's method averages the periodograms of successive segments, each weighted by a Hann window
and overlapping the previous segment by half its length. Reducing `f_min` gives finer resolution
but fewer segments to average. Here the segment spans the full 10 s recording.

The default segment length before rounding is a quarter of the series, with a minimum of
two samples and a maximum of 1000. Two-sample segments have equal weights.
Use `f_min = 0` for a single segment (the last sample is omitted for odd lengths).
A positive `f_min` that requires more samples than the series contains gives an error.

For times with units, pass a frequency such as `0.1u"Hz"`. A plain number has units reciprocal
to those of the time axis, so `0.1` for times in milliseconds means 100 Hz.

## Units and scale

`powerspectrum` divides the result of [`energyspectrum`](@ref) by the duration of the series,
giving power per unit frequency (e.g., `V^2/Hz` for voltages sampled in seconds).
The spectrum omits negative frequencies without doubling the positive half, so the
integral is about half the mean square of the series. Give the zero-frequency term half weight
when summing over frequencies.

For long recordings of stationary noise, expect about half the power density returned by
`DSP.welch_pgram`. The ratio can differ for other signals since `powerspectrum` rescales
the estimate using the energy of the entire recording.

## Multivariate series

`powerspectrum` computes a spectrum per column, retaining the variable labels.

```@example spec
m = Timeseries(randn(10000, 3), t, Var([:a, :b, :c]))
Sm = powerspectrum(m, 0.5)
dims(Sm)
```

## Colored noise

[`colorednoise`](@ref) simulates noise with power proportional to ``1/f^α``. For pink noise
(``α = 1``), the [log-log plot](../../TimeseriesMakie/recipes.md#Spectrum) has a slope near −1.

```@example spec
using CairoMakie, TimeseriesMakie
pink = colorednoise(0.0:0.001:100.0; α = 1.0)   # power ∝ 1/f
plotspectrum(powerspectrum(pink, 0.1))
```

## Log-frequency sampling

[`logsample`](@ref) takes the geometric mean of the power in each bin of equal width in
logarithmic frequency. Each decade then contributes about the same number of points to a
[spectral fit](peaks.md), even though most of the original samples lie at high frequencies.

```@example spec
P = powerspectrum(pink, 0.1)
L = logsample(P[𝑓 = 1 .. 500])
length(P), length(L)
```

```@example spec
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, collect(freqs(P))[2:end], collect(parent(P))[2:end];
       color = (:gray, 0.5), label = "linear")
scatter!(ax, collect(lookup(L, 𝑓)), collect(parent(L));
         label = "logsample")
axislegend(ax)
fig
```

The first two frequencies determine the bin width. Starting at 1 Hz here, well above the
0.1 Hz resolution, gives narrower bins than starting at 0.1 Hz. Frequencies must be positive
and ascending. Use [`logbin`](@ref) to keep the individual samples in each bin.

Both functions take one spectrum at a time without units. For a multivariate spectrum,
strip the units and map over variables.

```@example spec
plain = ustripall(Sm)[𝑓 = 5 .. 400]
stack(map(logsample, eachslice(plain; dims = Var))) |> dims
```

## Wavelet spectrograms

With `ContinuousWavelets` loaded, [`waveletspectrogram`](@ref) computes the continuous wavelet
transform of a regular series. Here a 20 Hz oscillation starts 2 s into a 5 Hz tone.

```@example wavelet
using TimeseriesTools, ContinuousWavelets, CairoMakie
t = 0:0.002:4
slow = sin.(2π * 5 .* t)
fast = (t .> 2) .* sin.(2π * 20 .* t)                   # joins at 2 s
tones = Timeseries(slow .+ fast, t)
W = waveletspectrogram(tones; pass = 40)[𝑓 = 1 .. 40]   # up to 40 Hz
dims(W)
```

The magnitude of each complex coefficient measures the amplitude at that time and frequency.
Compare magnitudes within a transform, since the scale depends on the series length and `Q`.

```@example wavelet
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Frequency (Hz)")
heatmap!(ax, times(W), freqs(W), parent(abs.(W)))
fig
```

The slice `𝑓 = 1 .. 40` excludes the coefficient labeled 0 Hz, which averages components
below the lowest wavelet frequency (here 3.1 Hz), including the mean.

| Keyword | Meaning |
|:---|:---|
| `pass` | Highest frequency to keep |
| `moth` | Mother wavelet, stretched to each frequency (default `Morlet(2π)`) |
| `Q` | Number of voices (wavelets) per octave |
| `β` | Spacing of the scales (the stretch factors) |

Strip units with `ustripall(x)` before transforming a series. A multivariate series gives
a time × frequency × variable array. For a `CuArray`, omit `pass` to compute the transform
on the GPU.

## Spectra of single segments

[`_powerspectrum`](@ref) and [`_energyspectrum`](@ref) retain the spectra of individual
segments along the `window` dimension. Use these spectra to inspect the variation
between segments or choose another average.

```@example spec
W = _powerspectrum(x, 1.0)  # 1 Hz: 1000-sample segments, half overlapping
size(W)
```

## Reference

```@docs
powerspectrum
energyspectrum
_powerspectrum
_energyspectrum
colorednoise
logsample
logbin
waveletspectrogram
```
