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

The [recipes](index.md#Recipes) use the same syntax as Makie. For example, `trajectory(x, y)`
creates a figure, while `trajectory!(ax, x, y)` draws on an existing axis.

```julia
using TimeseriesMakie, CairoMakie, TimeseriesTools, Random
```

The figures use the [Foresight](https://github.com/brendanjohnharris/Foresight.jl) theme.

## Trajectory

`color = :speed` uses the distance between consecutive points, without dividing by
the sampling interval. For equally spaced samples the distance is proportional to
speed. `color = :time` uses the sample index even for irregular sampling.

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

The spiral starts at the rim, where consecutive points are farthest apart (blue, upper left),
and ends at the center (blue, upper right).

```@shortdocs; canonical=false
trajectory
```

## Shadows

Pass the same `limits` to `Axis3` and `shadows!` to project the path onto the three axis panes.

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

If rotating the axis exposes the opposite pane, change the corresponding entry of
`swapshadows = (true, true, false)`.

```@shortdocs; canonical=false
shadows
```

## Traces

`traces(x, y, Z)` plots each column of `Z` against `x`, colored by the corresponding value of `y`.
Here the color gives the phase shift of each sine wave.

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

`spacing = :even` separates the vertical ranges of adjacent traces (middle), while
`spacing = :close` shifts each trace until the two curves touch (right). Both panels
multiply the shift by `offset = 1.5` to leave a gap. If traces with different means still
overlap, center each column first. A `NaN` leaves a gap only in the affected trace.

`traces(X)` uses the variable labels of a multivariate time series as `y`, substituting column
indices for nonnumeric labels such as `:a` or `"CA1"`. For a single color, use
`traces(X; linecolor = :blue)`.

```@shortdocs; canonical=false
traces
```

## Trail

`trail` increases the opacity along the path, showing the direction of motion in a still figure.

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

The upper right panel colors the spiral by point index. In the lower left, `alpha = i -> i^3`
makes earlier points fade faster, since `trail` rescales the cubed indices to the interval
from 0 to 1. The lower right shows only the last 100 points.

To animate the spiral, update the `Observable` with one new point per frame.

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

By default, `kinetic` narrows the line at tight turns and where two parts of the curve
approach each other.

```@example TimeseriesMakie
x = -π:0.1:π
kinetic(x, sin.(x))
```

The line narrows toward the end of the chirp and during the burst at 0.5 s.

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

Only `linewidth = :curv` (the default) adjusts the width to the spacing between cycles.
With `:x` or `:y`, the width follows that coordinate. For constant width, give a number.
A vector of widths raises an error.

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

In the `:x` panel, the last cycles merge as the line approaches the maximum width.
Here `basewidth = 1.5` gives a range of 0.375 to 10.5 pixels. Set the limits directly
with `widthrange = (1, 11)`. Only the points determine the axis limits, so the axis
can clip a thick line.

### Dense passages

At each point, `:curv` estimates the radius of the largest tangent disk that contains
no other part of the curve. Since the radius is measured in pixels, zooming in can widen
the line.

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

`crowding` sets the fraction of the available diameter that the line fills. At `1`, parallel
lines can touch, although tight turns still limit the width in the burst (upper right).

`taper` limits the relative change in width per pixel along the curve. At `0.005` the line
narrows well before the burst (lower left), while at `0.2` the change is confined to the
burst (lower right).

### Drawing method

On `CairoMakie`, the default `geometry = :auto` draws a continuous line (`:mesh`, left).
Compare the joins when drawing each segment at a single width (`:segments`, right).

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

With `:segments`, the width changes in steps (top right). The ends of adjacent segments
overlap, darkening the joins at sharp corners and along the translucent spiral.
Use `:mesh` for uniform opacity or for one color per point.

```@shortdocs; canonical=false
kinetic
```

## Spike raster

Each row shows the spikes of one of 40 neurons, simulated with exponential interspike intervals
at rates of 2 to 20 Hz. The panels order the neurons by index, spike count, and time of the first
spike, respectively.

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

`sortby = :rate` places the most active neurons at the top. A function such as `first` takes
each neuron's vector of spike times and gives the sorting key, with the smallest key at the bottom.

For a `Bool` matrix, use one row per neuron and one column per time point.
With `TimeseriesTools` loaded, a labeled matrix can have the dimensions in either order,
since `spikeraster`, `psth`, and `ratemap` read the times from `𝑡` even when the times have units.

For one vector of spike times per neuron, strip units with `spikeraster(ustripall.(spikes))`
or convert the vectors to [spike trains](../TimeseriesTools/analysis/spiketrains.md), which
can retain the units.

```julia
trains = spiketrain.(spikes)
spikeraster(trains)
```

```@shortdocs; canonical=false
spikeraster
```

## PSTH

To draw a peri-stimulus time histogram (PSTH) for the 40 neurons, pool their
[spike times](#Spike-raster) into one vector.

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

The left panel gives the population rate, while the right shows the average rate per neuron
(`nneurons = 40`) in 0.5 s bins. For spike times with units, give
`binwidth` a unit of time too, e.g., `100u"ms"`. To pool several spike trains, use
`psth(reduce(vcat, spiketimes.(trains)))`.

The first bin starts at the earliest spike, so time zero need not coincide with a bin edge.
For fixed edges, use `hist` and weight each spike by the reciprocal of the bin width.

```julia
t = reduce(vcat, spikes)      # all spike times, relative to the stimulus
w = fill(1 / 0.1, length(t))  # 1 / bin width, for a rate in spikes / s
hist(t; bins = -0.5:0.1:1, weights = w)
```

```@shortdocs; canonical=false
psth
```

## Rate map

For a separate rate estimate per neuron, use `ratemap` with a matrix of spike counts.
Here we count [spikes](#Spike-raster) in 10 ms intervals (left) and average over 50
consecutive samples (right).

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

`ratemap` averages the counts over `binwidth` samples (0.5 s here), discarding any incomplete
final bin. Use a `Bool` matrix only if each neuron fires at most once per sample.

For firing rates in Hz, multiply the counts by the sampling rate (100 Hz) and pass the times in
seconds as the first argument.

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

[`plotspectrum`](@ref) sets logarithmic scales, limits, and axis labels for a spectrum.
Pass `spectrum(x)`, since `plotspectrum(x)` fails for a time series. The two peaks correspond to
tones at 10 and 40 Hz in colored noise.

```@example TimeseriesMakie
Random.seed!(7)
t = 0.002:0.002:4
tones = 3 .* sin.(2π .* 10 .* t) .+ 2 .* sin.(2π .* 40 .* t)
x = colorednoise(t; α = 1.2) .+ tones

plotspectrum(spectrum(x); peaks = 2, pwindow = 5)
```

Set a label with `axis = (; xlabel = "Frequency (Hz)")`, or call `plotspectrum!(ax, spectrum(x))`
to keep existing labels. For other axis scales, use [`spectrumplot`](@ref) or `spectrumplot!`.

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

`peaks = 2` marks the two most [prominent peaks](../TimeseriesTools/analysis/peaks.md#Finding-peaks).
Each peak must be maximal over `pwindow` samples on either side. At a spacing of 1 Hz,
the default of 10 excludes the peak at 10 Hz, since the plotted frequencies start at 1 Hz.
Reduce `pwindow` or use a finer spacing, e.g., `spectrum(x, 0.25)`.

`annotate = true` labels each peak with its frequency. Pass two functions to format both coordinates.

```julia
format = (f -> round(f; digits = 1), y -> round(y; digits = 2))
plotspectrum(spectrum(x); peaks = 2, pwindow = 5, annotate = format)
```

### Multivariate spectra

The right panel shows the median and interquartile range (IQR) across the ten trials at
each frequency. For the mean plus or minus one standard deviation, load `Statistics` and
set `average = mean` and `width = x -> 2std(x)`, since `width` gives the full width of
the band. On a logarithmic axis, a nonpositive lower bound is drawn at half the
smallest positive value.

```@docs; canonical=false
spectrumplot
```

```@example TimeseriesMakie
Makie.set_theme!() # hide
nothing # hide
```
