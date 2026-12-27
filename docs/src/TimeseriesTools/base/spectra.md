```@meta
CurrentModule = TimeseriesBase
```

# Spectrum arrays

A spectrum is stored like a time series, with a frequency axis in place of the time axis. You can read its
frequencies, or make a spectrum from values of your own.

## Frequencies of a spectrum

Most spectra come from `powerspectrum`, `energyspectrum`, or `waveletspectrogram` (see
[Spectra and spectrograms](../analysis/spectra.md)). A spectrum has the dimension [`𝑓`](@ref) where a series
has `𝑡`:

```@example spec
using TimeseriesTools, Random
Random.seed!(0)
x = Timeseries(randn(2000), 0.0:0.01:19.99)
S = powerspectrum(x, 0.1)        # a frequency spacing of 0.1
S isa UnivariateSpectrum, dims(S)
```

[`freqs`](@ref) returns the frequencies, as [`times`](@ref) returns the times of a series:

```@example spec
freqs(S)[1:4]
```

## From frequencies and values

[`Spectrum`](@ref) makes a spectrum from the frequencies and the values, in this order. `Timeseries(x, t)`
takes the values first, so take care: swapping the arguments of `Spectrum` gives no error.

```@example spec
P = Spectrum(0.0:0.5:2.0, [0.1, 0.4, 0.9, 0.4, 0.1])
P isa UnivariateSpectrum
```

## Spectrograms

A spectrogram shows how a spectrum changes over time. The first dimension is time, and the second is
frequency. To compute a spectrogram from a series, see
[Wavelet spectrograms](../analysis/spectra.md#Wavelet-spectrograms).

## Logarithmic frequencies

The dimensions [`Log𝑓`](@ref) and [`Log10𝑓`](@ref) hold `log(f)` and `log10(f)` instead of the frequency
`f`. Both are meant for fitting and plotting on a logarithmic frequency axis (see
[Peaks and spectral fitting](../analysis/peaks.md)).

## Type names

To write a method for one kind of spectrum, use the name of its type, as in `g(S::UnivariateSpectrum)`. Like the
[type names of time series](timeseries.md#Type-names), these names are aliases for a [`ToolsArray`](@ref) of a
particular kind:

| Type | Dimensions |
|:---|:---|
| [`AbstractSpectrum`](@ref) | `𝑓` first, then any others |
| [`UnivariateSpectrum`](@ref) | `𝑓` only |
| [`MultivariateSpectrum`](@ref) | `𝑓`, and a second one, such as `Var` |
| [`RegularSpectrum`](@ref) | `𝑓` first, with frequencies stored as a range |
| [`AbstractSpectrogram`](@ref) | `𝑡` and `𝑓` first, then any others |
| [`RegularSpectrogram`](@ref) | `𝑡` and `𝑓` first, with regularly sampled times |
| [`MultivariateSpectrogram`](@ref) | `𝑡`, `𝑓`, and a third one, such as `Var` |

- `waveletspectrogram` returns a `RegularSpectrogram`.
- A `MultivariateSpectrogram` holds one spectrogram for each variable.
- `Log𝑓` and `Log10𝑓` are not subtypes of `FrequencyDim`, so an array over one of these dimensions is not
  an `AbstractSpectrum`.

## Reference

```@docs
AbstractSpectrum
RegularSpectrum
UnivariateSpectrum
MultivariateSpectrum
Spectrum
AbstractSpectrogram
RegularSpectrogram
MultivariateSpectrogram
freqs
TimeseriesBase.Spectra.FreqIndex
TimeseriesBase.Spectra.RegularFreqIndex
```
