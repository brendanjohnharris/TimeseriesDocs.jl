```@meta
CurrentModule = TimeseriesBase
```

# Spectrum arrays

## Frequencies of a spectrum

[`powerspectrum`](../analysis/spectra.md) and `energyspectrum` replace the time dimension
`𝑡` with frequency [`𝑓`](@ref).

```@example spec
using TimeseriesTools, Random
Random.seed!(0)
x = Timeseries(randn(2000), 0.0:0.01:19.99)
S = powerspectrum(x, 0.1)        # a frequency spacing of 0.1
S isa UnivariateSpectrum, dims(S)
```

```@example spec
freqs(S)[1:4]
```

## From frequencies and values

[`Spectrum`](@ref) takes frequencies first and values second, reversing the argument order
of `Timeseries(x, t)`. With two vectors of equal length, swapping the arguments can silently
interchange the axis and the data.

```@example spec
P = Spectrum(0.0:0.5:2.0, [0.1, 0.4, 0.9, 0.4, 0.1])
P isa UnivariateSpectrum
```

## Spectrograms

A [wavelet spectrogram](../analysis/spectra.md#Wavelet-spectrograms) is a `RegularSpectrogram`
with time first and frequency second. `freqs` reads the frequency axis of either a spectrum
or a spectrogram.

## Logarithmic frequencies

[`Log𝑓`](@ref) and [`Log10𝑓`](@ref) label an axis with `log(f)` and `log10(f)`, respectively.
Neither is a `FrequencyDim`, so an array with either as the first dimension falls outside
`AbstractSpectrum`.

## Type names

As for [time series](timeseries.md#Type-names), use the following aliases for dispatch.

| Type | Dimensions |
|:---|:---|
| [`AbstractSpectrum`](@ref) | `𝑓` first, then any others |
| [`UnivariateSpectrum`](@ref) | `𝑓` only |
| [`MultivariateSpectrum`](@ref) | `𝑓`, and a second one, such as `Var` |
| [`RegularSpectrum`](@ref) | `𝑓` first, with frequencies stored as a range |
| [`AbstractSpectrogram`](@ref) | `𝑡` and `𝑓` first, then any others |
| [`RegularSpectrogram`](@ref) | `𝑡` and `𝑓` first, with regularly sampled times |
| [`MultivariateSpectrogram`](@ref) | `𝑡`, `𝑓`, and a third one, such as `Var` |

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
