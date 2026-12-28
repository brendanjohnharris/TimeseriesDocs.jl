```@meta
CurrentModule = TimeseriesMakie
```

```@setup TimeseriesMakie
using CairoMakie
using CairoMakie.Makie.PlotUtils
using CairoMakie.Colors
using Makie
using Foresight
using TimeseriesMakie
using TimeseriesTools
using Statistics
using Random
import Makie.Linestyle
import TimeseriesMakie: kinetic, kinetic!, trajectory, trajectory!
showable(::MIME"text/plain", ::AbstractVector{C}) where {C<:Colorant} = false
showable(::MIME"text/plain", ::PlotUtils.ContinuousColorGradient) = false
Makie.set_theme!(Foresight.foresight(); linecap = :butt,   # round ends would show as dots in a trail
    Kinetic = (; basewidth = 1.5))                         # the line widths of the Makie default theme
```

# Recipes

This page has an example of every recipe, followed by the settings that you are most likely to change.
To choose a recipe, see the [table of recipes](index.md#Recipes). The examples use these packages:

```julia
using TimeseriesMakie, CairoMakie, TimeseriesTools, Random
```

Every recipe has two forms: `trajectory(x, y)` makes a new figure, and `trajectory!(ax, x, y)` draws
into the axis `ax`. The figures use the [Foresight](https://github.com/brendanjohnharris/Foresight.jl)
theme, so their colors differ from the Makie defaults.

## Trajectory

`trajectory` draws a path in two or three dimensions, and can color it by speed or by time. Use it to
see how two or three variables change together, such as the position of an animal or the state of a
model.

This example draws a spiral that runs from the rim to the center:

```@example TimeseriesMakie
ϕ = reverse(0:0.1:8π)
x = ϕ .* cos.(ϕ)
y = ϕ .* sin.(ϕ)

f = Figure(size = (600, 600))

ax = Axis(f[1, 1]; title = "Speed (default)")
trajectory!(ax, x, y)

ax = Axis(f[1, 2]; title = "Time")
trajectory!(ax, x, y; color = :time)

ax = Axis(f[2, 1]; title = "One color")
trajectory!(ax, x, y; color = :gray)

ax = Axis3(f[2, 2]; title = "3D")
trajectory!(ax, x, y, x .* y)
hidedecorations!(ax; grid = false)

f
```

Red is low and blue is high, so the spiral is fastest at its rim (top left panel) and ends at its center
(top right panel).

- `color = :speed`, the default, uses the distance between consecutive points, and does not divide by the
  time between them.
- `color = :time` uses the index of each point, not its time stamp.
- A vector with one number per point colors the path by your own values.
- A color, such as `:gray`, applies to the whole path.

```@shortdocs; canonical=false
trajectory
```

## Shadows

A path in three dimensions is hard to judge from one viewpoint. `shadows` adds its projections onto the
three panes of the axis, the walls and the floor:

```@example TimeseriesMakie
ϕ = reverse(0:0.1:8π)
x = ϕ .* cos.(ϕ)
y = ϕ .* sin.(ϕ)
z = x .* y
limits = (extrema(x), extrema(y), extrema(z))

f = Figure(size = (500, 500))
ax = Axis3(f[1, 1]; title = "Shadows", limits, protrusions = 60)
lines!(ax, x, y, z)                             # the path itself
shadows!(ax, x, y, z; limits, linewidth = 0.5)

f
```

- Pass the same `limits` to the axis and to `shadows!`, so that the shadows lie on the panes. By
  default, `shadows!` takes the limits from the data.
- `swapshadows` sets the pane that receives each shadow, with one entry each for `x`, `y`, and `z`:
  `true` is the upper limit of that axis, and `false` the lower. The default is `(true, true, false)`.
- If you rotate an `Axis3` until it shows the opposite pane, change the entry of that axis.

```@shortdocs; canonical=false
shadows
```

## Traces

`traces` draws each column of a matrix as a line. Use it to compare many channels, trials, or parameter
values that share one time axis.

This example draws five shifted sine waves, first on top of each other, and then apart. The colors show
`y`, which has one value per column:

```@example TimeseriesMakie
x = 0:0.1:10
y = range(0, π; length = 5)
Z = stack([sin.(x .+ i) for i in y])      # one column per value of y

f = Figure(size = (900, 300))

ax = Axis(f[1, 1]; title = "Unstacked")
p = traces!(ax, x, y, Z)
Colorbar(f[1, 2], p)

ax = Axis(f[1, 3]; title = "Even")
p = traces!(ax, x, y, Z; spacing = :even, offset = 1.5)
Colorbar(f[1, 4], p)

ax = Axis(f[1, 5]; title = "Close")
p = traces!(ax, x, y, Z; spacing = :close, offset = 1.5)
Colorbar(f[1, 6], p)

f
```

`spacing` shifts each column relative to the one before:

- A number shifts each column up by that much, in data units.
- `:even` uses the same shift between all neighboring columns, large enough that no two neighbors overlap.
  The first column is on top. If the lowest value of any column is above the highest value of the one
  before, the shift is upwards instead.
- `:close` places each column on top of the one before, so that the two touch where they are closest.
- `NaN` leaves a gap in its own column only.

`offset` multiplies these shifts, so it has no effect at the default `spacing = 0`. Here, `offset = 1.5`
leaves a gap between the columns. Above 1, columns with different levels can still overlap, so subtract the
mean of each column first.

You can also pass a multivariate time series, as in `traces(X)`. The labels of its variables then set the
colors, as `y` does here. Labels that are names, such as `:a` or `"CA1"`, count as 1, 2, 3, and so on. To draw
all columns in one color, use `traces(X; linecolor = :blue)`.

```@shortdocs; canonical=false
traces
```

## Trail

`trail` draws a path that fades into the past: the last point is opaque, and earlier points are more and
more transparent. Use it to animate a path, or to show its direction in a still figure:

```@example TimeseriesMakie
ϕ = reverse(0:0.1:8π)
x = ϕ .* cos.(ϕ)
y = ϕ .* sin.(ϕ)

f = Figure(size = (600, 600))

ax = Axis(f[1, 1]; title = "Default")
trail!(ax, x, y)

ax = Axis(f[1, 2]; title = "Colormap")
trail!(ax, x, y; color = eachindex(x))

ax = Axis(f[2, 1]; title = "Alpha^3")
trail!(ax, x, y; alpha = i -> i^3)

ax = Axis(f[2, 2]; title = "Shorter trail")
trail!(ax, x, y; n_points = 100)

linkaxes!(contents(f.layout))
hidedecorations!.(contents(f.layout))
f
```

- `color` takes one number per point, and looks up the colors in the colormap.
- `alpha = i -> i^3` makes the trail fade faster than the default. The function takes the index of each
  point, and its values are scaled to the range from 0 to 1.
- `n_points` limits the trail to that many of the last points.

To animate a trail, put the points into an `Observable`, a container that redraws the plot when its value
changes. This code adds one point of the spiral per frame, and saves a video:

```julia
f = Figure(size = (300, 300))
r = 50
ax = Axis(f[1, 1]; limits = ((-r, r), (-r, r)))     # keeps the axis still
hidedecorations!(ax)

points = Observable([Point2f(x[1], y[1])])
trail!(ax, points; n_points = 100)

record(f, "trail_animation.mp4", zip(x, y)) do point
    points[] = push!(points[], Point2f(point))
end
```

```@shortdocs; canonical=false
trail
```

## Kinetic

`kinetic` draws a line of varying width, by default as wide as the curve has room for. Use it for a
series that mixes slow and fast passages, so that a fast passage stays legible beside a slow one.

The simplest call takes two coordinates. This curve has room everywhere, so its line has the full width:

```@example TimeseriesMakie
x = -π:0.1:π
kinetic(x, sin.(x))
```

A faster oscillation leaves less room, and the line becomes thinner:

```@example TimeseriesMakie
t = range(0, 1; length = 3000)
chirp = sin.(2π .* (1 .+ 12 .* t) .* t)     # from 1 Hz to 25 Hz
burst = sin.(2π .* 1.5 .* t) .+
        0.45 .* sin.(2π .* 45 .* t) .* exp.(-((t .- 0.5) ./ 0.04) .^ 2)

f = Figure(size = (860, 420))

ax = Axis(f[1, 1]; title = "Chirp")
kinetic!(ax, t, chirp)

ax = Axis(f[2, 1]; title = "Slow carrier, fast burst")
kinetic!(ax, t, burst)

hidedecorations!.(contents(f.layout))
f
```

### Line width

`linewidth` sets what the width follows:

| `linewidth` | Width of the line |
|:---|:---|
| `:curv` (default) | as wide as the curve has room for |
| `:x` or `:y` | follows that coordinate, between the two widths in `widthrange` |
| a number | constant |

This example draws the same curve with four settings:

```@example TimeseriesMakie
x = range(-2π, 2π; length = 400)
y = sin.(5x) .* exp.(-abs.(x) ./ 6)

f = Figure(size = (860, 220))
for (j, linewidth) in enumerate([:curv, :x, :y, 4])
    panel = Axis(f[1, j]; title = repr(linewidth))
    hidedecorations!(panel)
    kinetic!(panel, x, y; linewidth)
end
f
```

- Only `:curv` adapts to neighboring strands, the parts of the curve that run side by side. With `:x`, the
  wide end merges the last cycles, and a constant width must suit the densest passage.
- `widthrange` sets the smallest and the largest width, as in `widthrange = (1, 11)`.
- Without `widthrange`, the widths range from 0.25 to 7 times `basewidth`, which defaults to the line
  width of your theme. The figures use 1.5, the line width of Makie's default theme, which gives 0.375 to
  10.5 pixels.
- `linewidthscale` multiplies the width.
- A vector of widths is not accepted.
- Widths are always in pixels, and only the points set the axis limits. A wide line can therefore be cut
  off at the edge of the axis.
- If you zoom, `:curv` is measured again, while the other widths stay the same.

### Dense passages

`crowding` and `taper` control the width of a `:curv` line where the curve has little room. This example
draws the burst from above with a small and a large value of each:

```@example TimeseriesMakie
f = Figure(size = (860, 560))

ax = Axis(f[1, 1]; title = "crowding = 0.2")
kinetic!(ax, t, burst; crowding = 0.2)

ax = Axis(f[1, 2]; title = "crowding = 1")
kinetic!(ax, t, burst; crowding = 1)

ax = Axis(f[2, 1]; title = "taper = 0.005")
kinetic!(ax, t, burst; taper = 0.005)

ax = Axis(f[2, 2]; title = "taper = 0.2")
kinetic!(ax, t, burst; taper = 0.2)

hidedecorations!.(contents(f.layout))
f
```

- `crowding` is the fraction of the room that the line fills. At `1`, two long strands close
  together just touch. The burst stays thinner, since its tight turns limit the width too (upper right).
- `taper` is the largest relative change in width per pixel along the curve. At a low value, each tight spot
  narrows the line far around it (lower left), so the width is even across an oscillation. At a high value,
  only the spot itself is narrow (lower right), so the rest of an isolated thin loop keeps its full width.
- `gamma` increases the contrast: above the default of 1, narrow parts become narrower, and the full width
  stays the same.
- Where the points are unevenly spaced, the line can be thinner than the room allows.

The room at a point is the radius of the largest disc that touches the curve there and holds no other
part of the curve. On a circle of radius `R`, the room is `R`. Between two strands at a distance `d`, the
room is `d/2`. A tight turn and a nearby strand therefore narrow the line in the same way.

The room is measured in pixels, so the widths follow the axis rather than the data. If you zoom into a
dense passage, the line becomes thicker as the structure becomes visible.

### Drawing method

`geometry` sets how the line is drawn. The keyword is read once, when the plot is made, so a later
change has no effect.

| `geometry` | How the line is drawn | Backends |
|:---|:---|:---|
| `:mesh` | one shape that tapers linearly between points, with round joins and ends | all |
| `:segments` | one piece per interval, each with a single width | all |
| `:lines` | one `lines` call with a width per point, much like `:mesh` | `GLMakie`, `WGLMakie` |
| `:auto` (default) | `:lines` with `GLMakie` and `WGLMakie`, `:mesh` with other backends | all |

This example compares `:mesh` and `:segments` for a smooth curve, for sharp corners, and for a
translucent spiral:

```@example TimeseriesMakie
smooth_x = range(-2π, 2π; length = 200)
smooth_y = sin.(smooth_x) .* exp.(-abs.(smooth_x) ./ 6)

sharp_x = 0:8
sharp_y = Float64[0, 1, 0, 1, 0, 1, 0, 1, 0]

ϕ = range(0.6, 4π; length = 250)
loop_x = ϕ .* cos.(ϕ)
loop_y = ϕ .* sin.(ϕ)

cases = [
    ("Smooth", smooth_x, smooth_y, (linewidth = :curv,)),
    ("Sharp", sharp_x, sharp_y, (linewidth = :y, linewidthscale = 1.2)),
    ("Overlapping", loop_x, loop_y,
     (linewidth = :curv, linewidthscale = 0.7, alpha = 0.5)),
]

f = Figure(size = (740, 620))
for (j, geometry) in enumerate([:mesh, :segments]),
    (i, (name, x, y, settings)) in enumerate(cases)

    panel = Axis(f[i, j])
    hidedecorations!(panel)
    kinetic!(panel, x, y; geometry, settings...)
end
for (j, geometry) in enumerate([:mesh, :segments])
    Label(f[0, j], repr(geometry); font = :bold, tellwidth = false,
          padding = (0, 0, 4, 0))
end
for (i, case) in enumerate(cases)
    Label(f[i, 0], case[1]; font = :bold, rotation = π / 2,
          tellheight = false, padding = (0, 4, 0, 0))
end
colgap!(f.layout, 10)
rowgap!(f.layout, 10)
f
```

- With `:segments`, the width steps from one interval to the next, so a smooth curve has a beaded edge.
  The joints are left to `linecap`, which sets the shape of line ends.
- `:segments` draws each joint twice, so a translucent line darkens at every point, and a sharp turn
  leaves a visible lattice. `:mesh` has the same opacity along the whole line.
- Of the two, only `:mesh` accepts one color per point.
- `CairoMakie` cannot vary the width within one path, so `:lines` throws an error there if the width varies.
  The figure therefore leaves out `:lines`.

```@shortdocs; canonical=false
kinetic
```

## Spike raster

`spikeraster` draws one marker per spike, with time along `x` and one row per neuron. Use it to see the
activity of a population at a glance.

This example simulates 40 neurons that fire at 2 to 20 Hz, with exponentially distributed intervals between
their spikes. `sortby` reorders the rows, which is usually what makes the structure of a population visible:

```@example TimeseriesMakie
Random.seed!(42)
rates = shuffle(range(2, 20; length = 40))           # Hz, one per neuron
spikes = [cumsum(randexp(300) ./ r) for r in rates]  # spike times in s
spikes = [t[t .< 10] for t in spikes]                # the first 10 s

f = Figure(size = (900, 320))

ax = Axis(f[1, 1]; title = "Id order", xlabel = "Time (s)",
          ylabel = "Neuron")
spikeraster!(ax, spikes)

ax = Axis(f[1, 2]; title = "sortby = :rate", xlabel = "Time (s)")
spikeraster!(ax, spikes; sortby = :rate)

ax = Axis(f[1, 3]; title = "sortby = first", xlabel = "Time (s)")
spikeraster!(ax, spikes; sortby = first)

f
```

`sortby = :rate` puts the most active neurons at the top. If `sortby` is a function, it is applied to the
spike times of each neuron: `first` sorts by the first spike, with the earliest at the bottom.

You can pass the spikes in any of these forms:

- one vector of spike times per neuron, as above. The times must have no units.
- one [spike train](../TimeseriesTools/analysis/spiketrains.md) per neuron, as in `spikeraster(trains)`
  below. The times can have units.
- two vectors, as in `spikeraster(times, ids)`: the time of each spike, and the number of its neuron
- a `Bool` matrix, neurons × time, that is `true` where a neuron spikes
- with `TimeseriesTools` loaded, a labeled `Bool` matrix over time and neuron, in either order. The time
  axis is read from its labels. `psth` and `ratemap` accept such a matrix too.

This code makes one spike train per neuron, and plots the trains:

```julia
trains = spiketrain.(spikes)
spikeraster(trains)
```

```@shortdocs; canonical=false
spikeraster
```

## PSTH

`psth` draws a peri-stimulus time histogram: it pools the spikes of all neurons, counts them in bins, and
shows the firing rate over time. Use it to see how a population responds to a stimulus.

The input is a single vector of spike times, a single spike train, or a labeled `Bool` matrix. This example
pools the `spikes` of the [spike raster](#Spike-raster) above:

```@example TimeseriesMakie
pooled = reduce(vcat, spikes)

f = Figure(size = (720, 300))

ax = Axis(f[1, 1]; title = "Population rate", xlabel = "Time (s)",
          ylabel = "Spikes / s")
psth!(ax, pooled)

ax = Axis(f[1, 2]; title = "Per neuron, wider bins", xlabel = "Time (s)")
psth!(ax, pooled; binwidth = 0.5, nneurons = length(spikes))

f
```

- For several spike trains, pool their spike times: `psth(reduce(vcat, spiketimes.(trains)))`.
- `binwidth` sets the width of the bins, on the same scale as the spike times: 0.5 s here. If the times have
  units, the width needs a unit of time too, such as `100u"ms"` from `Unitful`.
- `nneurons` is the number of neurons. If you set it, the figure shows the rate per neuron.
- The first bin starts at the earliest spike, and no keyword moves the bins. A stimulus at time 0
  therefore usually falls inside a bin.

For bins with fixed edges, use the histogram of Makie, `hist`, and weight each spike by the inverse of the
bin width:

```julia
t = reduce(vcat, spikes)      # all spike times, relative to the stimulus
w = fill(1 / 0.1, length(t))  # 1 / bin width, for a rate in spikes / s
hist(t; bins = -0.5:0.1:1, weights = w)
```

```@shortdocs; canonical=false
psth
```

## Rate map

`ratemap` draws the firing rate of each neuron over time as a heatmap, with one row per neuron. Use it
where a PSTH would hide the differences between neurons.

The input is a matrix, neurons × time. This example counts the `spikes` of the
[spike raster](#Spike-raster) in samples of 10 ms:

```@example TimeseriesMakie
S = zeros(Int, length(spikes), 1000)    # neurons × time, 10 s at 100 Hz
for (i, t) in enumerate(spikes), tᵢ in t
    S[i, clamp(ceil(Int, tᵢ * 100), 1, 1000)] += 1
end

f = Figure(size = (760, 300))

ax = Axis(f[1, 1]; title = "Unbinned", xlabel = "Sample",
          ylabel = "Neuron")
ratemap!(ax, S)

ax = Axis(f[1, 2]; title = "binwidth = 50", xlabel = "Sample")
p = ratemap!(ax, S; binwidth = 50)
Colorbar(f[1, 3], p)

f
```

Most samples hold no spike, so the map without bins is hard to read. `binwidth` averages over that many
samples, and each value is then the mean number of spikes per sample.

- Samples at the end that do not fill a bin are left out.
- The matrix can also be a mask, that is, a `Bool` matrix that is `true` where a neuron spikes. A mask holds
  at most one spike per sample, so use samples short enough to separate the spikes.

To show rates in Hz, multiply the counts by the sampling rate. To label the time axis in seconds, pass the
times first:

```@example TimeseriesMakie
f = Figure(size = (430, 300))
ax = Axis(f[1, 1]; xlabel = "Time (s)", ylabel = "Neuron")
p = ratemap!(ax, (1:1000) ./ 100, S .* 100; binwidth = 50)
Colorbar(f[1, 2], p; label = "Rate (Hz)")
f
```

```@shortdocs; canonical=false
ratemap
```

## Spectrum

Two functions draw a power spectrum, and both need `TimeseriesTools`:

- [`plotspectrum`](@ref) sets the log scales, limits, and labels of the axis for you.
- [`spectrumplot`](@ref) is the recipe behind `plotspectrum`, and leaves the axis to you.

This example adds tones at 10 Hz and 40 Hz to colored noise, which has more power at low frequencies, and
marks the two peaks:

```@example TimeseriesMakie
Random.seed!(7)
t = 0.002:0.002:4
tones = 3 .* sin.(2π .* 10 .* t) .+ 2 .* sin.(2π .* 40 .* t)
x = colorednoise(t; α = 1.2) .+ tones

plotspectrum(spectrum(x); peaks = 2, pwindow = 5)
```

- The argument must be a spectrum. For a time series, `plotspectrum(x)` throws an error, so write
  `plotspectrum(spectrum(x))`.
- To set an axis label yourself, use `plotspectrum(spectrum(x); axis = (; xlabel = "Frequency (Hz)"))`.
- To draw into an existing axis, use `plotspectrum!(ax, spectrum(x))`. The function keeps the labels that
  `ax` already has.

With `spectrumplot!`, you set up the axis yourself. The next figure labels the peaks of the same spectrum,
and summarizes ten trials in one panel:

```@example TimeseriesMakie
X = cat([colorednoise(t; α = 1.2) .+ tones for _ in 1:10]...; dims = 2)

f = Figure(size = (860, 320))

ax = Axis(f[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Spectral density",
          title = "One trial, peaks marked")
spectrumplot!(ax, spectrum(x); peaks = 2, pwindow = 5,
              annotate = true, offset = (0, 6))    # labels above peaks

ax = Axis(f[1, 2]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", title = "Ten trials, median and IQR")
spectrumplot!(ax, spectrum(X))

f
```

### Peaks

`peaks = 2` marks the two most prominent peaks. The prominence is the height of a peak above the higher
of the two valleys that separate it from higher ground.

A peak must also be the largest value within `pwindow` samples on either side, so no peak is found closer
than `pwindow` samples to either end of the spectrum. The window counts samples, not hertz. The samples of
`spectrum(x)` are 1 Hz apart here, so the default of 10 spans 10 Hz on each side and misses the peak at
10 Hz. There are two ways to find that peak:

- Lower `pwindow`, as in the examples.
- Resolve the spectrum more finely: the samples of `spectrum(x, 0.25)` are 0.25 Hz apart, and the default
  then finds both peaks.

`annotate = true` labels each peak with its frequency. A pair of functions labels both coordinates and
formats them:

```julia
format = (f -> round(f; digits = 1), y -> round(y; digits = 2))
plotspectrum(spectrum(x); peaks = 2, pwindow = 5, annotate = format)
```

### Multivariate spectra

A multivariate spectrum is drawn as a line and a band. By default, the line is the median across the
variables, and the band is the interquartile range (IQR), which holds the middle half of the values.

`average` replaces the median, and `width` sets the band:

- a number: the full width of the band
- a vector: the full width at each frequency
- a function, such as `std`, which returns the full width at each frequency
- a pair of numbers: the distances below and above the line
- a pair of functions, which return the lower and the upper bound at each frequency
- `nothing`: no band

Numbers and vectors can have units. Without units, they are read in the unit of the spectrum.

For the mean and a band of one standard deviation on either side, load `Statistics`, and set
`average = mean` and `width = x -> 2std(x)`. On a logarithmic axis, a band that reaches zero or below ends at
half the smallest positive value of the spectrum.

```@docs; canonical=false
spectrumplot
```

```@example TimeseriesMakie
Makie.set_theme!() # hide
nothing # hide
```
