```@meta
CurrentModule = TimeseriesTools
```

# Quick start

Welcome to TimeseriesTools! Let's make a recording of two tones and see if we can tell their frequencies from a plot.

## Installation

You'll need Julia 1.11 or later. Start Julia and enter the following commands at the `julia>` prompt.

```julia
using Pkg
Pkg.add(["TimeseriesTools", "TimeseriesMakie", "CairoMakie", "Unitful"])
```

We'll use `TimeseriesTools` for the calculations and `Unitful` to give our measurements units.
To draw the plots we'll use [TimeseriesMakie](TimeseriesMakie/index.md) with the CairoMakie backend.

```@example quickstart
using TimeseriesTools, Unitful
using TimeseriesMakie, CairoMakie
```

## A first time series

Suppose we measure a voltage every hundredth of a second for ten seconds.
We'll add a 12 Hz tone to a 3 Hz tone with a larger amplitude.

```@example quickstart
t = 0:0.01:10
voltage = sin.(2π * 3 .* t) .+ 0.3 .* sin.(2π * 12 .* t)
nothing # hide
```

Now we can put the measurements and their times together with [`Timeseries`](@ref).
The values go first.

```@example quickstart
x = Timeseries(voltage * u"V", t * u"s"; name = "Voltage")
```

Have a look at the dimension labeled `𝑡` in the output. These are our measurement times.
We can read them back with [`times`](@ref) and ask how many samples we took per second.

```@example quickstart
times(x)[1:3], samplingrate(x)
```

## Plotting

Let's plot just the first second. We need 101 samples to include both 0 and 1 s. Since `x` already contains the times, we only have to pass one argument to `plot`.

```@example quickstart
plot(x[1:101])
```

!!! info
    In a notebook the plot appears below the code. In VS Code, look in the Julia plot pane.
    If you're working in a terminal, you can save the plot with `save("voltage.png", plot(x[1:101]))` and open the file.

The time axis is in deciseconds (`ds`), so 10 ds is one second. Can you count the three cycles? The faster oscillation is a little harder to pick out.
Let's plot the power at each frequency instead.

## A power spectrum

We'll use the whole recording for the [power spectrum](TimeseriesTools/analysis/spectra.md).
The second argument of [`powerspectrum`](@ref) lets us specify a frequency spacing, here half a hertz.

```@example quickstart
S = powerspectrum(x, 0.5u"Hz")
freqs(S)[1:3], unit(eltype(S))
```

In `S` each value now belongs to a frequency. The unit `s V²` is equivalent to `V²/Hz`.

Let's put ticks at the frequencies we used to make the recording so we can check where the peaks are.

```@example quickstart
plotspectrum(S; axis = (; xticks = [1, 3, 6, 12, 24, 48]))
```

Now we can see both peaks, at 3 and 12 Hz.

In the [tutorial](TimeseriesTools/tutorial.md) we'll use a peak like this to choose a filter for a noisy recording.
