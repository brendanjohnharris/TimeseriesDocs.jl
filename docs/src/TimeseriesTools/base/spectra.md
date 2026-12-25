```@meta
CurrentModule = TimeseriesBase
```

# Spectra

Spectrum types mirror the time-series hierarchy: an [`AbstractSpectrum`](@ref) is the
frequency-domain counterpart of a time series, with a frequency dimension ([`𝑓`](@ref))
replacing time. Spectrograms carry both a time and a frequency dimension.

```@example spec
using TimeseriesTools, Random
Random.seed!(0)
x = Timeseries(randn(2000), 0.0:0.01:19.99)
S = powerspectrum(x, 0.1)        # see Spectra and spectrograms
S isa UnivariateSpectrum, dims(S)
```

Most spectra come from [`powerspectrum`](../analysis/spectra.md), `energyspectrum`, or
`waveletspectrogram`. [`Spectrum`](@ref) assembles one directly. It takes the frequencies first and
the values second, the reverse of `Timeseries(x, t)`, and swapping them gives no error:

```@example spec
P = Spectrum(0.0:0.5:2.0, [0.1, 0.4, 0.9, 0.4, 0.1])
P isa UnivariateSpectrum
```

[`freqs`](@ref) returns the frequency lookup, as [`times`](@ref) does for time.

```@example spec
freqs(S)[1:4]
```

The two logarithmic dimensions, [`Log𝑓`](@ref) and [`Log10𝑓`](@ref), hold `log(f)` and
`log10(f)` rather than `f`. They are not `FrequencyDim`s, so an array indexed by one is not
an `AbstractSpectrum`; they exist for fitting and plotting in log-frequency space (see
[Peaks and spectral fitting](../analysis/peaks.md)).

## Spectrograms

A spectrogram is a `ToolsArray` whose first dimension is time and whose second is frequency.
The aliases follow the same pattern as the spectra:

| Alias | Dimensions |
|---|---|
| `AbstractSpectrogram` | `(𝑡, 𝑓, ...)` |
| `RegularSpectrogram` | as above, with a regularly sampled time axis |
| `MultivariateSpectrogram` | `(𝑡, 𝑓, Var)`, or another third dimension: one spectrogram per variable |

`waveletspectrogram` returns a `RegularSpectrogram`; see
[Spectra and spectrograms](../analysis/spectra.md#Wavelet-spectrograms).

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
