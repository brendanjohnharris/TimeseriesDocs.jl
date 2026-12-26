```@meta
CurrentModule = TimeseriesTools
```

# Tutorial

This tutorial follows one noisy recording from start to finish: you make a time series, plot it, compute
its spectrum, change its sampling rate, and filter out the noise.

## Installation

The time series and its spectrum need only `TimeseriesTools`, and `Unitful` for the units. The plots also need
[`TimeseriesMakie`](../TimeseriesMakie/index.md) and a Makie backend, such as `CairoMakie`. Some functions
work only after you load another package: here, `DataInterpolations` for new time points, and `DSP` for
filters and lower sampling rates. Install all of these packages with:

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful",
         "DataInterpolations", "DSP"])
```

## A noisy recording

The recording is a 5 Hz tone in noise, with times in seconds and values in volts. [`Timeseries`](@ref)
takes the values first, then the times:

```@example tutorial
using TimeseriesTools, Unitful
using Random; Random.seed!(183) # hide

t = range(0, 10; step = 0.01) * u"s"
tone = sin.(2π * 5 * ustrip.(t))           # ustrip removes the unit
noise = 0.3 .* randn(length(t))
x = Timeseries(tone .+ noise, t) * u"V"
samplingrate(x), duration(x)               # 1 s⁻¹ is 1 Hz
```

The result is a [`UnivariateTimeseries`](@ref): one variable along a time axis, [`𝑡`](@ref). The units are
part of the series: `unit(eltype(x))` is `V`, and `unit(eltype(lookup(x, 𝑡)))` is `s`, where
`lookup(x, 𝑡)` returns the time points.

## Plot

`plot` draws the series as a line. The figure shows the first 200 samples, on a time axis in tenths of a
second (`ds`), a unit chosen by Makie:

```@example tutorial
using CairoMakie, TimeseriesMakie
plot(x[1:200]; label = "recording")
```

- `plot` chooses `lines` for a series of one variable. The other line and point plots of Makie accept a
  series too: `scatter`, `stairs`, `stem`, and `barplot`.
- To plot the distribution of the values, for example with `hist`, remove the units first:
  `hist(ustripall(x))`.

## Power spectrum

In the power spectrum, the tone is a peak at 5 Hz. The second argument of [`powerspectrum`](@ref) is the
lowest frequency to resolve, here 0.5 Hz. `plotspectrum!` draws the spectrum into an axis of your own
figure:

```@example tutorial
S = powerspectrum(x, 0.5)
fig = Figure()
ax = Axis(fig[1, 1]; xticks = [1, 2, 5, 10, 20, 50])
plotspectrum!(ax, S)
fig
```

[Spectra and spectrograms](analysis/spectra.md) describes the keywords of `powerspectrum` and
`energyspectrum`, and wavelet spectrograms, which show how a spectrum changes over time.

## Sampling rate

`upsample` multiplies the sampling rate by a factor, and `resample` moves a series to any new time points,
here one every 4 ms. Both evaluate a smooth curve through the samples, and need `DataInterpolations`:

```@example tutorial
using DataInterpolations

y_dense = upsample(x, 4)                   # 4 times the sampling rate
y_grid = resample(x, 0.004u"s")            # one sample every 4 ms
samplingrate(y_dense), samplingrate(y_grid)
```

`downsample` divides the sampling rate by a factor, and needs `DSP`. The function filters the series
first, since fast components would otherwise reappear as slow ones:

```@example tutorial
using DSP

y_slow = downsample(x, 5)                  # filter, then keep 1 in 5
samplingrate(y_slow)
```

- `DSP` exports another `resample`. Once `DSP` is loaded, write `TimeseriesTools.resample` (see
  [Names exported twice](extensions.md#Names-exported-twice)).
- [Resampling and missing data](analysis/interpolation.md) lists all of these functions, and also covers
  fits over several axes at once, and `impute`, which fills `NaN` and `missing` values.

## Filter

`bandpass` keeps the frequencies between two limits, and also needs `DSP`. The band from 4 to 6 Hz
contains the tone, but little of the noise. The figure shows the same 200 samples as before:

```@example tutorial
y_band = bandpass(x, [4u"Hz", 6u"Hz"])
plot(y_band[1:200]; label = "4 to 6 Hz")
```

[Filtering and analytic signals](analysis/filtering.md) describes `bandpass`, `highpass`, and `lowpass`,
the Hilbert transform, the instantaneous frequency, phase, and amplitude, and [`phasestitch`](@ref), which
joins segments at matching phases.

## Next pages

- [Arrays and dimensions](base/arrays.md): `ToolsArray` and `ToolsDimension`, the types behind every
  series.
- [Sampling, windows, and derivatives](base/utils.md): `coarsegrain`, `buffer`, `window`, `delayembed`,
  derivatives, and circular statistics.
- [Spike trains](analysis/spiketrains.md): types for event times, spectra of spikes, and
  [`stoic`](@ref), which compares two spike trains.
- [Feature extraction](analysis/features.md): describe series by a few numbers, and classify them.
- [Extensions](extensions.md): which package to load for which function.
