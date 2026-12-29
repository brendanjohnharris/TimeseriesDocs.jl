```@meta
CurrentModule = TimeseriesBase
```

# Spectrum arrays

A spectrum has one value per frequency for each variable.
Like a time series, a spectrum is a [`ToolsArray`](@ref) and supports [selection by label](arrays.md#Selection-by-label).

## Frequencies of a spectrum

[`powerspectrum`](../analysis/spectra.md) and `energyspectrum` replace the time dimension `𝑡` with the frequency dimension [`𝑓`](@ref).
Here we specify a frequency spacing of 0.1 for a signal sampled 100 times per second.

```@example spec
using TimeseriesTools, Random
Random.seed!(0)
x = Timeseries(randn(2000), 0.0:0.01:19.99)
S = powerspectrum(x, 0.1)        # a frequency spacing of 0.1
S isa UnivariateSpectrum, dims(S)
```

The frequencies run from 0 to 50 Hz.
[`freqs`](@ref) returns the frequency labels, as [`times`](@ref) returns the sample times.

```@example spec
freqs(S)[1:4]
```

## From frequencies and values

To construct a spectrum from a vector of values, pass the frequencies first and the values second to [`Spectrum`](@ref).

```@example spec
P = Spectrum(0.0:0.5:2.0, [0.1, 0.4, 0.9, 0.4, 0.1])
P isa UnivariateSpectrum
```

`Spectrum(f, x)` takes the arguments in the reverse order to `Timeseries(x, t)`.
If the two vectors have the same length, swapping them can give a spectrum with the wrong labels and no error.

## Spectrograms

A spectrogram shows how a spectrum changes over time.
The first dimension is time and the second is frequency, so `freqs` reads the labels on the second dimension.

Load `ContinuousWavelets` to compute a [wavelet spectrogram](../analysis/spectra.md#Wavelet-spectrograms) with `waveletspectrogram`.
The result is a [`RegularSpectrogram`](@ref), which requires regularly spaced times.
The frequencies can be unevenly spaced.

## Logarithmic frequencies

[`Log𝑓`](@ref) and [`Log10𝑓`](@ref) label an axis with `log(f)` and `log10(f)`, respectively.
The first dimension of an `AbstractSpectrum` must be a `FrequencyDim`, such as `𝑓`.
Neither logarithmic dimension qualifies, so `freqs` no longer applies after replacing `𝑓` with either one.

## Type names

As for [time series](timeseries.md#Type-names), use the type names below in method signatures.
For example, `g(S::UnivariateSpectrum)` accepts a vector such as `P`.
The frequencies form a range, so `P` is also a [`RegularSpectrum`](@ref).

For several variables, a `MultivariateSpectrum` has one column per variable and a `MultivariateSpectrogram` has one slice per variable along the third dimension.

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
