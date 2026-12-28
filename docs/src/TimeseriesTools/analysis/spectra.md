```@meta
CurrentModule = TimeseriesTools
```

# Spectra and spectrograms

A spectrum shows how much power a series has at each frequency, and a spectrogram shows how the frequencies
change over time.

| Task | Function | Package |
|:---|:---|:---|
| Compute the power at each frequency | [`powerspectrum`](@ref) | none |
| Compute the energy at each frequency | [`energyspectrum`](@ref) | none |
| Simulate noise with a power-law spectrum | [`colorednoise`](@ref) | none |
| Space a spectrum evenly on a logarithmic axis | [`logsample`](@ref) | none |
| Follow the frequencies over time | [`waveletspectrogram`](@ref) | `ContinuousWavelets` |
| Inspect the spectra of single segments | [`_powerspectrum`](@ref) | none |

## Power spectra

`powerspectrum` returns the power of a regularly sampled series at each frequency. The second argument
sets the spacing of the frequencies, here 0.1 Hz:

```@example spec
using TimeseriesTools, Random, Statistics
Random.seed!(0)
t = 0.0:0.001:9.999   # 10 s at 1 kHz
x = Timeseries(sin.(2π * 5 .* t) .+ 0.2randn(length(t)), t)
S = powerspectrum(x, 0.1)
```

The result is an [`AbstractSpectrum`](@ref): an array with a frequency axis in place of the time axis. The
frequencies run from zero to half the sampling rate, here 500 Hz.

The spectrum is computed by Welch's method. The series is cut into overlapping segments, and each segment
is multiplied by a Hann window, which fades out its ends. Each segment is then Fourier transformed, and
the spectra of all segments are averaged.

- [`freqs`](@ref) returns the frequencies of a spectrum.
- To plot a spectrum, use `plotspectrum` (see [Recipes](../../TimeseriesMakie/recipes.md#Spectrum)).
- `spectrum` is an alias for `powerspectrum`.

## Frequency resolution

The second argument of `powerspectrum`, `f_min`, is the lowest frequency to resolve, and sets the spacing
of the frequencies:

```@example spec
freqs(S)[2] - freqs(S)[1]      # equal to f_min
```

- A lower `f_min` means longer segments and a finer spacing, but fewer segments to average.
- Each segment has `samplingrate(x) / f_min` samples, rounded up to an even number, so the spacing can be
  slightly finer than `f_min`.
- By default, a segment has 1000 samples, or a quarter of the series if that is shorter.
- `f_min = 0` uses the whole series as one segment, or all samples but the last if their number is odd.
- A positive `f_min` throws an error if the segments would be longer than the series.
- For a series with units, give `f_min` a unit too: `0.1u"Hz"` suits times in seconds and in milliseconds.
  A plain number is read in the inverse of the time unit, so with times in milliseconds, `0.1` means 0.1 per
  millisecond.

## Units and scale

The units of the series carry through: values in `V` and times in `s` give a power spectrum in `V^2/Hz`.

- The power spectrum is the energy spectrum, which `energyspectrum` returns, divided by the duration of
  the series. Its values are therefore power per unit of frequency, rather than energy.
- The spectrum is one-sided, which means that it leaves out the negative frequencies. The values are not
  doubled to account for the missing half.
- The integral of the power spectrum is therefore about half the mean square of the series. In a sum over
  the frequencies, count the value at zero only half.
- For long recordings of steady noise, the values are about half of those from `DSP.welch_pgram`. For other
  series, the ratio can differ, since the spectrum is rescaled to the energy of the whole series.

## Multivariate series

Each variable of a multivariate series is analyzed separately. The result is a
[`MultivariateSpectrum`](@ref), which keeps the other dimensions:

```@example spec
m = Timeseries(randn(10000, 3), t, Var([:a, :b, :c]))
Sm = powerspectrum(m, 0.5)
dims(Sm)
```

## Colored noise

`colorednoise` simulates noise whose power falls as 1/f^α, over a range of times. Many examples on these
pages use such noise as a test signal. On the logarithmic axes of `plotspectrum`, its spectrum is a
straight line:

```@example spec
using CairoMakie, TimeseriesMakie
pink = colorednoise(0.0:0.001:100.0; α = 1.0)   # power ∝ 1/f
plotspectrum(powerspectrum(pink, 0.1))
```

## Log-frequency sampling

On a logarithmic axis, most samples of a spectrum crowd together at high frequencies, where the noise of
the spectrum is also largest. `logsample` averages the spectrum in bins of equal width on that axis. The
result has samples at the same density along the whole axis, and less noise:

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

- The bins are as wide as the distance between the first two frequencies on the logarithmic axis, so the
  lower end of the range decides how fine the result is. Start a few steps above the resolution, as here
  at 1 Hz for a resolution of 0.1 Hz, rather than at the first frequency.
- Use `logsample` before you fit a [`MAPPLE`](@ref) model, which describes a spectrum by power laws and peaks
  (see [Peaks and spectral fitting](peaks.md)).
- [`logbin`](@ref) groups the samples into the same bins, without the average.
- `logsample` and `logbin` take one spectrum at a time, without units. Remove the units first, and map over
  the variables of a multivariate spectrum:

```@example spec
plain = ustripall(Sm)[𝑓 = 5 .. 400]
stack(map(logsample, eachslice(plain; dims = Var))) |> dims
```

## Wavelet spectrograms

With `ContinuousWavelets` loaded, `waveletspectrogram` shows which frequencies are present at each time.
The method is a continuous wavelet transform: at each time, the series is compared with short waves,
called wavelets, of different frequencies.

This example transforms a 5 Hz tone that is joined by a 20 Hz tone after 2 s:

```@example wavelet
using TimeseriesTools, ContinuousWavelets, CairoMakie
t = 0:0.002:4
slow = sin.(2π * 5 .* t)
fast = (t .> 2) .* sin.(2π * 20 .* t)                   # joins at 2 s
tones = Timeseries(slow .+ fast, t)
W = waveletspectrogram(tones; pass = 40)[𝑓 = 1 .. 40]   # up to 40 Hz
dims(W)
```

The result has a time axis and a frequency axis, and its values are complex. Take `abs` for the magnitude
at each time and frequency:

```@example wavelet
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Frequency (Hz)")
heatmap!(ax, times(W), freqs(W), parent(abs.(W)))
fig
```

- The magnitude is proportional to the amplitude of the series, but its scale depends on the length of the
  series and on `Q`. Compare values within one transform only.
- The first frequency of the full result, labeled 0 Hz, is not a wavelet, but an average of everything
  slower than the lowest wavelet (3.1 Hz for this 4 s series), including the mean. The example selects
  frequencies from 1 Hz to leave out that average.
- The transform needs plain numbers. For a series with units, pass `ustripall(x)`.
- A multivariate series is transformed in one batch, and gives a time × frequency × variable array.
- If the series is on a GPU (as a `CuArray`), the data stay there, but you cannot use `pass`.

These keywords control the transform:

| Keyword | Meaning |
|:---|:---|
| `pass` | Highest frequency to keep |
| `moth` | Mother wavelet, stretched to each frequency (default `Morlet(2π)`) |
| `Q` | Number of voices (wavelets) per octave |
| `β` | Spacing of the scales (the stretch factors) |

## Spectra of single segments

`_powerspectrum` and [`_energyspectrum`](@ref) return the spectrum of every segment, before the
average. Use these functions to inspect the spread across segments, or to average with something other than
the mean. The segments lie along a second dimension, `window`:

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
