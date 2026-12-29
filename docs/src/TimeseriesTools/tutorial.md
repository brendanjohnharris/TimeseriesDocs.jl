```@meta
CurrentModule = TimeseriesTools
```

# Tutorial

How much of a noisy recording can we recover if we know which frequencies to look for?
In this tutorial we'll make a recording ourselves, so we can compare the filtered signal with the tone we started with.

## Installation

If you've followed the [quick start](../quickstart.md), you'll already have the first four packages.
We'll also need `DSP` for the filter.

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful", "DSP"])
```

## A noisy recording

Let's record a 5 Hz tone for ten seconds. We'll take one voltage measurement every 0.01 seconds and add a random error to each measurement.

```@example tutorial
using TimeseriesTools, Unitful
using Random; Random.seed!(183) # hide

t = range(0, 10; step = 0.01) * u"s"
tone = sin.(2π * 5 * ustrip.(t))           # ustrip removes the unit
noise = 0.3 .* randn(length(t))
x = Timeseries(tone .+ noise, t) * u"V"
samplingrate(x), duration(x)               # 1 s⁻¹ is 1 Hz
```

Our recording has one variable, the voltage, so `x` is a [`UnivariateTimeseries`](@ref).
Notice that the sampling rate has a unit too. We took 100 samples per second.

## Plot

Let's have a look at the first 200 samples.

```@example tutorial
using CairoMakie, TimeseriesMakie
plot(x[1:200]; label = "recording")
```

Makie has picked deciseconds (`ds`) for the time axis. Each cycle of our tone lasts 2 ds, or 0.2 seconds.
It's hard to tell from the plot just where one cycle ends and the next begins.

## Power spectrum

To find the tone in the recording, we can look for a peak in the [power spectrum](analysis/spectra.md).
We'll calculate the power at intervals of 0.5 Hz.

```@example tutorial
S = powerspectrum(x, 0.5u"Hz")
nothing # hide
```

In the [quick start](../quickstart.md) we let `plotspectrum` create the figure and axis for us.
We can also make the axis ourselves. Let's do that here and put a tick at 5 Hz.

`Figure()` gives us an empty figure. We'll put an `Axis` in its first row and column, `fig[1, 1]`.
The `!` in [`plotspectrum!`](../TimeseriesMakie/recipes.md#Spectrum) tells us that we're adding to an existing axis.
To display the result, we end the block with `fig`.

```@example tutorial
fig = Figure()
ax = Axis(fig[1, 1]; xticks = [1, 2, 5, 10, 20, 50])
plotspectrum!(ax, S)
fig
```

The highest peak lines up with our tick at 5 Hz.

## Filter

To keep the peak at 5 Hz and reduce the noise on either side, we'll use a [band-pass filter](analysis/filtering.md) with cutoffs at 4 and 6 Hz.

```@example tutorial
using DSP
y_band = bandpass(x, [4u"Hz", 6u"Hz"])
```

Let's plot the filtered recording on top of the original tone.
To use the same numbers for the time axis in both calls to `lines!`, we'll pass the times explicitly.
`parent(y_band)` gives us the vector of filtered voltages and `ustrip` removes their units.
We can put the legend in the second row of the figure to leave room for both curves.

```@example tutorial
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Voltage (V)")
lines!(ax, ustrip.(t[1:200]), tone[1:200]; label = "Original tone")
lines!(ax, ustrip.(t[1:200]), ustrip.(parent(y_band)[1:200]);
       linestyle = :dash, label = "Filtered recording")
Legend(fig[2, 1], ax; orientation = :horizontal)
fig
```

Follow the crests of the dashed line. Even where the amplitudes differ, we can count the same ten cycles in the two curves.

At 100 Hz we have 20 samples per cycle. To see how to change the sampling rate, have a look at [Resampling and missing data](analysis/interpolation.md).
