```@meta
CurrentModule = TimeseriesTools
```

# Spectra and spectrograms

A power spectrum shows how the power of a signal is distributed over frequency.
A [spectrogram](#Wavelet-spectrograms) shows how that distribution changes with time.

## Power spectra

[`powerspectrum`](@ref) estimates the power spectral density of a regularly sampled series.
Here we add noise to a 5 Hz tone and sample the signal once per millisecond.

```@example spec
using TimeseriesTools, Random
Random.seed!(0)
t = 0.0:0.001:9.999   # 10 s at 1 kHz
x = Timeseries(sin.(2π * 5 .* t) .+ 0.2randn(length(t)), t)
S = powerspectrum(x, 0.1)
```

The [spectrum](../base/spectra.md) has a frequency axis in place of the time axis, running from zero to half the sampling rate (500 Hz).
Use [`freqs`](@ref) to find the frequency at which the power is greatest.

```@example spec
freqs(S)[argmax(parent(S))]
```

The peak is at 5 Hz, the frequency of the tone.
`spectrum` is another name for `powerspectrum`.

### Frequency resolution

The second argument of `powerspectrum`, `f_min`, specifies the spacing between frequencies.

```@example spec
freqs(S)[2] - freqs(S)[1]
```

Resolving frequencies 0.1 Hz apart requires all 10 s of data.
For a spacing of 1 Hz, a segment of 1 s suffices.
Use [`_powerspectrum`](@ref) to compute a separate spectrum for each segment.

```@example spec
W = _powerspectrum(x, 1.0)
size(W)
```

The 19 columns along the `window` dimension correspond to segments starting at 0, 0.5, 1 s, and so on.
Each segment overlaps half of the previous one.

`powerspectrum(x, 1.0)` averages these 19 spectra (Welch's method).
Before the Fourier transform, a Hann window reduces the weight of samples near the ends of each segment.
For segments of two samples the weights are equal.

The segment length is `samplingrate(x) / f_min` rounded up to an even number of samples.
Rounding can give a slightly finer spacing than requested.
If the segment is longer than the series, `powerspectrum` throws an error.

By default, a segment contains a quarter of the samples, with a minimum of two and a maximum of 1000 before rounding.
To use a single segment, pass `0` for `f_min`. For an odd number of samples, this omits the last sample.

### Units and scale

If the times have units, you can specify `f_min` in hertz, e.g., `0.1u"Hz"`.
A plain number is in inverse time units, so `0.1` with times in milliseconds means 100 Hz.

`powerspectrum` divides the [energy spectrum](@ref energyspectrum) by the duration of the series.
For voltages in volts sampled at times in seconds, the result is power per unit frequency in V²/Hz.
[`_energyspectrum`](@ref) returns the energy spectrum of each segment before averaging.

Only the nonnegative frequencies are included, with no doubling of the positive terms.
To integrate the spectrum, sum the values with half weight at zero and multiply by the frequency spacing.
The result is about half the mean square of the signal.

For long recordings of stationary noise, expect about half the power density of a one-sided `DSP.welch_pgram` at interior frequencies with the same window.
The ratio can differ for other signals since `powerspectrum` rescales the estimate using the energy of the full recording.

### Multivariate series

For a multivariate series, `powerspectrum` computes one spectrum per column.

```@example spec
m = Timeseries(randn(10000, 3), t, Var([:a, :b, :c]))
Sm = powerspectrum(m, 0.5)
dims(Sm)
```

The [`MultivariateSpectrum`](@ref) retains the variable labels `:a`, `:b`, and `:c`.

## Log-frequency sampling

[`colorednoise`](@ref) simulates noise with power proportional to ``1/f^α``.
For pink noise (``α = 1``), a tenfold increase in frequency corresponds to a tenfold decrease in power.

```@example spec
using CairoMakie, TimeseriesMakie
pink = colorednoise(0.0:0.001:100.0; α = 1.0)   # power ∝ 1/f
P = powerspectrum(pink, 0.1)
plotspectrum(P)
```

The slope is close to −1 on the logarithmic axes of [`plotspectrum`](../../TimeseriesMakie/recipes.md#Spectrum).
The interval from 10 to 100 Hz contains ten times as many samples as the equally wide interval from 1 to 10 Hz.

To give both intervals similar weight in a [spectral fit](peaks.md), use [`logsample`](@ref).
By default, `logsample` takes the geometric mean of the power in each bin of equal width in log frequency.

```@example spec
L = logsample(P[𝑓 = 1 .. 500])
length(P), length(L)
```

The original spectrum contains 5001 frequencies. Starting at 1 Hz gives 66 bins.
Plot the averages over the original spectrum, omitting zero on the logarithmic axis.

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

The blue points are evenly spaced and vary less than the original values at high frequencies.
The first two frequencies in the selected range determine the bin width.
Starting at 0.1 Hz would give one bin per octave, since 0.2 Hz is twice the starting frequency.

Use [`logbin`](@ref) to retain the individual samples in each bin.
Both functions take one spectrum at a time, with positive, ascending frequencies and no units.
For a multivariate spectrum, strip the units and map over variables.

```@example spec
plain = ustripall(Sm)[𝑓 = 5 .. 400]
stack(map(logsample, eachslice(plain; dims = Var))) |> dims
```

## Wavelet spectrograms

A continuous wavelet transform compares the signal at each time with short waves of different frequencies.
Here a 5 Hz tone lasts 4 s and a 20 Hz tone begins halfway through the recording.

Load `ContinuousWavelets` to use [`waveletspectrogram`](@ref) with a regularly sampled series.
For a series with units, pass `ustripall(x)`.

```@example wavelet
using TimeseriesTools, ContinuousWavelets, CairoMakie
t = 0:0.002:4
slow = sin.(2π * 5 .* t)
fast = (t .> 2) .* sin.(2π * 20 .* t)                   # joins at 2 s
tones = Timeseries(slow .+ fast, t)
W = waveletspectrogram(tones; pass = 40)[𝑓 = 1 .. 40]   # up to 40 Hz
dims(W)
```

The lowest wavelet frequency is about 3.1 Hz.
The slice `𝑓 = 1 .. 40` excludes the column labeled 0 Hz, a local average that includes the mean and slower variations.
Use `abs` to plot the magnitude of the complex coefficient at each time and frequency.

```@example wavelet
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Frequency (Hz)")
heatmap!(ax, times(W), freqs(W), parent(abs.(W)))
fig
```

The band at 5 Hz spans the recording. The second band, at 20 Hz, appears at about 2 s.
Compare amplitudes within one transform, since the scale of the coefficients depends on the series length and `Q`.

| Keyword | Meaning |
|:---|:---|
| `pass` | Upper frequency limit |
| `moth` | Mother wavelet, stretched to each frequency (default `Morlet(2π)`) |
| `Q` | Number of wavelets per octave (default 32) |
| `β` | Spacing of the scales, logarithmic by default (`β = 1`) |

A multivariate series gives a time × frequency × variable array.
For data on the GPU in a `CuArray`, omit `pass` and select frequencies after the transform.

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
