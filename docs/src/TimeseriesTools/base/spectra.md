```@meta
CurrentModule = TimeseriesBase
```

# Spectrum arrays

A time series gives you a value at each time. A spectrum gives you a value at each frequency.
Both use [`ToolsArray`](@ref), so you can use the same [selectors](arrays.md#Selection-by-label).

## Frequencies of a spectrum

Let's look at the dimensions of a [power spectrum](../analysis/spectra.md).

```@example spec
using TimeseriesTools, Random
Random.seed!(0)
x = Timeseries(randn(2000), 0.0:0.01:19.99)
S = powerspectrum(x, 0.1)        # a frequency spacing of 0.1
S isa UnivariateSpectrum, dims(S)
```

The first dimension is now [`𝑓`](@ref). You can read off the frequencies with [`freqs`](@ref).

```@example spec
freqs(S)[1:4]
```

## From frequencies and values

You can also make a spectrum directly with [`Spectrum`](@ref).

```@example spec
P = Spectrum(0.0:0.5:2.0, [0.1, 0.4, 0.9, 0.4, 0.1])
P isa UnivariateSpectrum
```

!!! note
    Give the frequencies first in `Spectrum(f, x)`. It's easy to swap the arguments if you're used to `Timeseries(x, t)`.
    If the vectors are the same length, you may get a spectrum with the wrong labels and no error.

## Spectrograms

A spectrogram tells you how the spectrum changes over time.
The first dimension is time and the second is frequency. `freqs` works here too.
With `ContinuousWavelets` loaded, [`waveletspectrogram`](../analysis/spectra.md#Wavelet-spectrograms) returns a [`RegularSpectrogram`](@ref).
Here “regular” refers to the times, so the frequencies needn't be evenly spaced.

## Logarithmic frequencies

[`Log𝑓`](@ref) and [`Log10𝑓`](@ref) hold `log(f)` and `log10(f)`, respectively.
These dimensions don't belong to `FrequencyDim`. Replacing `𝑓` by either one gives you an array outside `AbstractSpectrum`, so `freqs` no longer applies.

## Type names

As with [time series](timeseries.md#Type-names), you can use the aliases below in method signatures.
For example, `g(S::UnivariateSpectrum)` accepts a vector like `P`. For a matrix with one spectrum per column, use `MultivariateSpectrum`.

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
