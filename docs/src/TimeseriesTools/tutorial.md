```@meta
CurrentModule = TimeseriesTools
```

# Tutorial

A peak in the power spectrum gives the frequency of a tone in a noisy recording.
Here we use the peak to select a band of frequencies, then compare the filtered recording with the original tone.

## Installation

In addition to the [quick start](../quickstart.md) packages, install `DSP` for filtering and `DataInterpolations` for interpolation.

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful", "DataInterpolations", "DSP"])
```

## A noisy recording

We sample a 5 Hz tone every 0.01 s and add independent Gaussian noise to each sample.
The vector `tone` contains the voltage before adding noise.

```@example tutorial
using TimeseriesTools, Unitful
using Random
Random.seed!(183)

t = range(0, 10; step = 0.01) * u"s"
tone = sin.(2π * 5 * ustrip.(t))           # ustrip removes the unit
noise = 0.3 .* randn(length(t))
x = Timeseries(tone .+ noise, t) * u"V"
samplingrate(x), duration(x)               # 1 s⁻¹ is 1 Hz
```

Since the voltage is the only variable, `x` is a [`UnivariateTimeseries`](@ref).

## Plot

At 100 Hz the first 200 samples span 1.99 s. Use `plot` to draw this part of the recording.

```@example tutorial
using CairoMakie, TimeseriesMakie
plot(x[1:200]; label = "recording")
```

The time axis is in deciseconds (`ds`). The voltage rises and falls about once every 2 ds, with faster fluctuations due to the noise.

## Power spectrum

Use the full recording to estimate the [power spectrum](analysis/spectra.md) at intervals of 0.5 Hz.

```@example tutorial
S = powerspectrum(x, 0.5u"Hz")
nothing # hide
```

To mark the frequency of the original tone, create an axis with a tick at 5 Hz.
`fig[1, 1]` places the axis in the first row and column of the figure.
[`plotspectrum!`](../TimeseriesMakie/recipes.md#Spectrum) adds the spectrum to that axis.

```@example tutorial
fig = Figure()
ax = Axis(fig[1, 1]; xticks = [1, 2, 5, 10, 20, 50])
plotspectrum!(ax, S)
fig
```

The peak at 5 Hz stands above the noise across the rest of the spectrum.

## Filter

A [band-pass filter](analysis/filtering.md) with cutoffs at 4 and 6 Hz attenuates the noise outside the band containing the peak.
For a time axis with units, give both cutoffs frequency units as well.

```@example tutorial
using DSP
y_band = bandpass(x, [4u"Hz", 6u"Hz"])
```

The filtered series has the same times and units as `x`.
To compare the filtered recording with the original tone on a common axis, use the first 200 times for both.
`parent(y_band)` returns the vector of filtered voltages and `ustrip` removes the units.

```@example tutorial
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Voltage (V)")
lines!(ax, ustrip.(t[1:200]), tone[1:200]; label = "Original tone")
lines!(ax, ustrip.(t[1:200]), ustrip.(parent(y_band)[1:200]);
       linestyle = :dash, label = "Filtered recording")
Legend(fig[2, 1], ax; orientation = :horizontal)
fig
```

The crests of the filtered recording (dashed) coincide closely with those of the original tone.
The amplitude differs most in the first two cycles.

## Sampling rate

At a sampling rate of 100 Hz, each cycle of the 5 Hz tone contains 20 samples.
To reduce the sampling rate by a factor of five, `downsample` first attenuates high frequencies that would otherwise appear at lower frequencies.

```@example tutorial
y_slow = downsample(x, 5)
samplingrate(y_slow)
```

At 20 Hz, four samples remain per cycle.

For a higher sampling rate, [interpolate](analysis/interpolation.md) between samples.
`upsample` takes a factor, whereas `resample` accepts a sampling period.
Since `DSP` also exports `resample`, specify the package name.

```@example tutorial
using DataInterpolations
y_dense = upsample(x, 4)
y_grid = TimeseriesTools.resample(x, 4u"ms")
samplingrate(y_dense), samplingrate(y_grid)
```
