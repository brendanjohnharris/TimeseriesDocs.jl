```@meta
CurrentModule = TimeseriesTools
```

# Quick start

A time series stores the measurements and their times in one array.
In this example the voltage is the sum of two tones, each of which produces a peak in the power spectrum.
For measurements stored in a CSV file, see [Files from other programs](TimeseriesTools/base/io.md#Files-from-other-programs).

## Installation

Run these commands in Julia 1.11 or later.

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful"])
```

`TimeseriesTools` provides the time-series methods. Load `Unitful` to attach units to the measurements.
For the plots, load [TimeseriesMakie](TimeseriesMakie/index.md) with a Makie backend such as `CairoMakie`.

```@example quickstart
using TimeseriesTools, Unitful
using TimeseriesMakie, CairoMakie
```

## A first time series

The recording lasts 10 s, with one sample every 0.01 s.
We add a 12 Hz tone to a 3 Hz tone with a larger amplitude.

```@example quickstart
t = 0:0.01:10
voltage = sin.(2π * 3 .* t) .+ 0.3 .* sin.(2π * 12 .* t)
nothing # hide
```

[`Timeseries`](@ref) takes the values first and the sample times second.
The [units](TimeseriesTools/base/unitful.md) and the name are optional.

```@example quickstart
x = Timeseries(voltage * u"V", t * u"s"; name = "Voltage")
```

The result is a vector with one dimension, time (`𝑡`).
Use [`times`](@ref) to retrieve the sample times and [`samplingrate`](@ref) to find the number of samples per second.

```@example quickstart
times(x)[1:3], samplingrate(x)
```

The sampling rate is 100 Hz, written as `100.0 s⁻¹`.

## Plotting

`plot` reads the times from the series. At 100 Hz, the first 101 samples include both ends of the first second.
You can also [select this interval by time](TimeseriesTools/base/arrays.md#Selection-by-label) with `x[𝑡 = 0u"s" .. 1u"s"]`.

```@example quickstart
plot(x[1:101])
```

The time axis is in deciseconds (`ds`), so 10 ds is one second.
The 3 Hz tone completes three cycles in that second. The smaller ripples come from the 12 Hz tone.

To save the figure from a terminal, use `save("voltage.png", plot(x[1:101]))`.

## A power spectrum

A [power spectrum](TimeseriesTools/analysis/spectra.md) separates the two tones by frequency.
Both 3 and 12 Hz fall on a grid with a spacing of 0.5 Hz.
With this spacing, [`powerspectrum`](@ref) averages the spectra of overlapping 2 s segments of the recording.

```@example quickstart
S = powerspectrum(x, 0.5u"Hz")
freqs(S)[1:3], unit(eltype(S))
```

Each value in `S` is a power spectral density, with units of `s V²` or equivalently `V²/Hz`.

`plotspectrum` uses logarithmic axes. To read the frequencies of the two peaks, include ticks at 3 and 12 Hz.

```@example quickstart
plotspectrum(S; axis = (; xticks = [1, 3, 6, 12, 24, 48]))
```

The larger peak at 3 Hz corresponds to the slower oscillation. The smaller peak at 12 Hz corresponds to the ripples in the voltage trace.
The [tutorial](TimeseriesTools/tutorial.md) uses the frequency of a peak to filter a noisy recording.
