```@meta
CurrentModule = TimeseriesTools
```

# Quick start

## Installation

The examples use `TimeseriesTools` for analysis and `Unitful` for physical units.
Plotting requires `TimeseriesMakie` and a Makie backend such as `CairoMakie`.

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful"])
```

`TimeseriesTools` and `TimeseriesMakie` require Julia 1.11 or later. Julia 1.10 installs
`TimeseriesTools` 0.8, which lacks `resample`, `impute`, and `downsample`.

## A first time series

[`Timeseries`](@ref) takes the values followed by the time points, with an optional `name`.

```@example quickstart
using TimeseriesTools, TimeseriesMakie, CairoMakie

t = 0:0.01:1
x = Timeseries(sin.(2π .* t), t; name = "sine")
```

The vector `x` has one dimension, time ([`𝑡`](@ref)). Since the samples are 0.01 time units
apart, the sampling rate is 100.

```@example quickstart
times(x)[1:3], samplingrate(x)
```

`plot(x)` uses the time points as the horizontal coordinates and the name of the series as the label.

```@example quickstart
plot(x)
```

## A power spectrum

For brown noise, the power spectral density falls as ``1/f^2``.

```@example quickstart
using Unitful
using Random; Random.seed!(1) # hide

t = range(0, 100; step = 0.005) * u"s"    # 100 s at 200 Hz
x = colorednoise(t; α = 2.0) * u"V"       # α = 2: brown noise
plot(x[1:2000]; label = "brown noise")    # the first 10 s
```

The second argument of [`powerspectrum`](@ref) sets the frequency resolution, here 0.1 Hz.
`plotspectrum` labels both logarithmic axes using the [units](TimeseriesTools/base/unitful.md)
of the series.

```@example quickstart
S = powerspectrum(x, 0.1u"Hz")
plotspectrum(S)
```

The [spectrum](TimeseriesTools/base/spectra.md) is indexed by frequency in hertz,
with power spectral density in ``\mathrm{V^2/Hz}``.

```@example quickstart
freqs(S)[1:3], unit(eltype(S))      # s V² is the same unit as V²/Hz
```

To analyze a recording of your own, [read the data from a file](TimeseriesTools/base/io.md#Files-from-other-programs)
or follow the [tutorial](TimeseriesTools/tutorial.md) to resample and filter a noisy signal.
