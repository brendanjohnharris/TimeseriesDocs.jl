```@meta
CurrentModule = TimeseriesTools
```

# Tutorial

We estimate the frequency of a sinusoid in noise, then isolate the oscillation with a band-pass filter.

## Installation

The [quick start](../quickstart.md) packages suffice for the spectrum and plots.
Resampling also requires `DataInterpolations` for interpolation and `DSP` for antialiasing.

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful",
         "DataInterpolations", "DSP"])
```

## A noisy recording

We sample a 5 Hz sinusoid with additive Gaussian noise at 100 Hz for 10 s.

```@example tutorial
using TimeseriesTools, Unitful
using Random; Random.seed!(183) # hide

t = range(0, 10; step = 0.01) * u"s"
tone = sin.(2π * 5 * ustrip.(t))           # ustrip removes the unit
noise = 0.3 .* randn(length(t))
x = Timeseries(tone .+ noise, t) * u"V"
samplingrate(x), duration(x)               # 1 s⁻¹ is 1 Hz
```

`x` is a [`UnivariateTimeseries`](@ref) with values in volts (`unit(eltype(x))`)
and time points in seconds (`unit(eltype(lookup(x, 𝑡)))`).

## Plot

The first 200 samples span just under two seconds. Makie labels the time axis in deciseconds (`ds`).

```@example tutorial
using CairoMakie, TimeseriesMakie
plot(x[1:200]; label = "recording")
```

## Power spectrum

With a frequency resolution of 0.5 Hz, the [power spectrum](analysis/spectra.md)
shows a peak at 5 Hz.

```@example tutorial
S = powerspectrum(x, 0.5)
fig = Figure()
ax = Axis(fig[1, 1]; xticks = [1, 2, 5, 10, 20, 50])
plotspectrum!(ax, S)
fig
```

## Sampling rate

We can [resample](analysis/interpolation.md) the recording by specifying a factor
(`upsample`, here to 400 Hz) or a sampling period (`resample`, here 4 ms or 250 Hz).

```@example tutorial
using DataInterpolations

y_dense = upsample(x, 4)                   # 4 times the sampling rate
y_grid = resample(x, 4u"ms")               # one sample every 4 ms
samplingrate(y_dense), samplingrate(y_grid)
```

To reduce the sampling rate to 20 Hz, use `downsample`, which filters the recording
before taking every fifth sample to suppress aliasing.

```@example tutorial
using DSP

y_slow = downsample(x, 5)                  # filter, then keep 1 in 5
samplingrate(y_slow)
```

Since `DSP` also exports `resample`, use [`TimeseriesTools.resample`](extensions.md#Names-exported-twice)
after loading both packages.

## Filter

[`bandpass`](analysis/filtering.md) attenuates the noise outside 4 to 6 Hz.
Compare the first 200 samples of the filtered recording with the [original](#Plot).

```@example tutorial
y_band = bandpass(x, [4u"Hz", 6u"Hz"])
plot(y_band[1:200]; label = "4 to 6 Hz")
```
