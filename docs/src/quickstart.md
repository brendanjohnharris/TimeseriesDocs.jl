```@meta
CurrentModule = TimeseriesTools
```

# Quick start

On this page, you install the packages, plot a first time series, and compute a power spectrum.

## Installation

`TimeseriesTools` contains the data type and the analysis functions. `TimeseriesMakie` adds the plots. To
draw them, you also need a Makie backend, such as `CairoMakie`. `Unitful` supplies the units.

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful"])
```

`TimeseriesTools` and `TimeseriesMakie` need Julia 1.11 or later. On Julia 1.10, `Pkg.add` installs
`TimeseriesTools` 0.8, an older version without `resample`, `impute`, and `downsample`.

## A first time series

Make a series with [`Timeseries`](@ref). The values come first, then the time points. A name is
optional:

```@example quickstart
using TimeseriesTools, TimeseriesMakie, CairoMakie

t = 0:0.01:1
x = Timeseries(sin.(2π .* t), t; name = "sine")
```

The result is a labeled vector, with a time point for each value. The one dimension of the vector is
time, written [`𝑡`](@ref). [`times`](@ref) returns the time points, and [`samplingrate`](@ref) the number
of samples per unit of time:

```@example quickstart
times(x)[1:3], samplingrate(x)
```

With `TimeseriesMakie` loaded, `plot` chooses the type of plot: `lines` for a series, and `heatmap` for
a matrix. The name of the series appears in the legend and on the axis:

```@example quickstart
plot(x)
```

## A power spectrum

A power spectrum shows how much each frequency contributes to a series. The example series is brown
noise, whose power falls as ``1/f^2``, with a time axis in seconds and values in volts:

```@example quickstart
using Unitful
using Random; Random.seed!(1) # hide

t = range(0, 100; step = 0.005) * u"s"    # 100 s at 200 Hz
x = colorednoise(t; α = 2.0) * u"V"       # α = 2: brown noise
plot(x[1:2000]; label = "brown noise")    # the first 10 s
```

[`powerspectrum`](@ref) computes the spectrum, here in ``\mathrm{V^2/Hz}``. The second argument is the
lowest frequency to resolve, here 0.1 Hz. `plotspectrum`, from `TimeseriesMakie`, sets logarithmic axes
and reads the labels from the units:

```@example quickstart
S = powerspectrum(x, 0.1u"Hz")
plotspectrum(S)
```

The spectrum is another labeled array, with a frequency for each value:

```@example quickstart
freqs(S)[1:3], unit(eltype(S))      # s V² is the same unit as V²/Hz
```

## Units

Units are optional. If your series has units:

- The units carry over to filtered and resampled series, to spectra, and to line plots.
- Give frequencies, time points, and sampling periods a unit too. Any unit of the same kind
  works, such as `4u"ms"` for a series in seconds.
- Some functions need plain numbers, which `ustripall(x)` returns. Examples are [`logsample`](@ref),
  [MAPPLE fits](TimeseriesTools/analysis/peaks.md) of a spectrum,
  [wavelet spectrograms](TimeseriesTools/analysis/spectra.md#Wavelet-spectrograms), and
  [autocorrelations](TimeseriesTools/analysis/stats.md#Autocorrelation).

## Next pages

- [Tutorial](TimeseriesTools/tutorial.md): one longer example, with resampling and filtering.
- [Files from other programs](TimeseriesTools/base/io.md#Files-from-other-programs): read your own
  recordings from a `.csv` file.
- [Feature extraction](TimeseriesTools/analysis/features.md): turn a set of time series into a table of
  features, and classify the series.
- [Building feature sets](TimeseriesTools/analysis/featuresets.md): choose features by name or keyword,
  and add your own.
- [Time series](TimeseriesTools/base/timeseries.md): the types of time series, which decide how the
  analysis functions treat a series.
- [Recipes](TimeseriesMakie/recipes.md): every plot of `TimeseriesMakie`, with an example.
