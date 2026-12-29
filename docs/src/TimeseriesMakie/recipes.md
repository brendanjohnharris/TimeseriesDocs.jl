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

The examples below use the following packages.

```@example TimeseriesMakie
using TimeseriesMakie, CairoMakie, TimeseriesTools, Random
```

As with other Makie plots, `trajectory(x, y)` creates a figure and `trajectory!(ax, x, y)` adds a plot to an existing axis.
The figures here use the [Foresight](https://github.com/brendanjohnharris/Foresight.jl) theme.

## Trajectory

```@shortdocs; canonical=false
trajectory
```

### Coloring a spiral

The points on this spiral get closer together as we approach the center.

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

Compare the two plots in the first row. With `color = :speed` the color tells you how far we moved from one point to the next.
This is proportional to speed if the time steps are equal.
With `color = :time` the color follows the point index, even if the time steps vary.

## Shadows

```@shortdocs; canonical=false
shadows
```

Pass the same `limits` to `Axis3` and `shadows!` to place the projections on the panes of the axis.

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

If you rotate the axis, you may want to move a projection to the opposite pane.
For example, `swapshadows = (true, true, true)` moves the projection on the floor to the top.

## Traces

```@shortdocs; canonical=false
traces
```

### Spacing

Here the columns of `Z` are sine waves and `y` contains their phase offsets.
We use the same offsets to color the lines in all three plots.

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

Notice the order of the colors. With `spacing = :even` the first sine wave is at the top.
With `:close` each wave goes above the preceding one. We've increased `offset` to leave a gap between them.

`offset` multiplies the spacing, so changing it has no effect at the default `spacing = 0`.
If the columns have different means, you may want to center them first to avoid overlaps.
A `NaN` leaves a gap in just one trace.

With [`traces(X)`](index.md#Plotting-time-series) the variable labels take the place of `y`.
For names like `:a` and `:b` the colors follow the column numbers. Use `linecolor = :blue` for a single color.

## Trail

```@shortdocs; canonical=false
trail
```

### Transparency

By default, the last point of the trail is opaque. You can make the older parts fade faster with a function of the point index, or limit the number of points with `n_points`.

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

### Animation

To animate the same spiral, put the points in an `Observable`.
Updating its value redraws the trail. Here we add one point per frame and save the result as a video.

```julia
f = Figure(size = (300, 300))
r = 50
ax = Axis(f[1, 1]; limits = ((-r, r), (-r, r)))     # keeps the axis still
hidedecorations!(ax)

points = Observable([Point2f(x[1], y[1])])
trail!(ax, points; n_points = 100)

record(f, "trail_animation.mp4", zip(x[2:end], y[2:end])) do point
    points[] = push!(points[], Point2f(point))
end
```

## Kinetic

```@shortdocs; canonical=false
kinetic
```

### Examples

```@example TimeseriesMakie
x = -π:0.1:π
kinetic(x, sin.(x))
```

Compare a tone that gets faster with one that has a short burst of rapid oscillations.
In both plots the line gets thinner where the turns are close together.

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

You can also vary the width with either coordinate or give it a fixed value in pixels.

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

Try setting `widthrange = (1, 11)` for the first three plots.
The limits of the axis depend only on the points, so a wide stroke can get clipped at the edge.
Only `:curv` adapts to the available space when you zoom in.

### Dense passages

Here we vary `crowding` and `taper` for the same burst.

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

Increasing `crowding` lets the line fill more of the space between neighboring turns.
Notice how far the narrowing extends on either side of the burst in the bottom left plot.
A larger `taper` lets the line widen again more quickly.

### Drawing method

CairoMakie uses `geometry = :mesh` by default.
Compare the joins in the sharp turns and the opacity of the two spirals.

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

With `:segments` each segment has a constant width. Overlapping ends can leave dark spots on a translucent line.
Use `:mesh` if you want a continuous taper or a different color at each point.

## Spike raster

```@shortdocs; canonical=false
spikeraster
```

### Sorting neurons

Here we simulate ten seconds of activity for 40 neurons with a burst at 4 s.
Each element of `spikes` is a vector of spike times in seconds.

```@example TimeseriesMakie
Random.seed!(42)
rates = shuffle(range(2, 20; length = 40))           # Hz, one per neuron
spikes = map(rates) do r
    background = cumsum(randexp(300) ./ r)
    burst = 4 .+ 0.1 .* randn(round(Int, 2r))
    sort(vcat(background[background .< 10], burst))
end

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

`sortby = :rate` puts the neurons with the most spikes at the top.
You can also pass a function of the spike times. In the last plot, the neuron that fired first is at the bottom.

### Spike trains

For times with units, convert each vector to a [spike train](../TimeseriesTools/analysis/spiketrains.md) before plotting it.
You can use the same call for the unitless times above.

```@example TimeseriesMakie
trains = spiketrain.(spikes)
spikeraster(trains)
```

With `TimeseriesTools` loaded, `spikeraster`, `psth`, and `ratemap` also accept a labeled `Bool` matrix with one dimension for time (`𝑡`) and one for neurons, in either order.
The time labels give the spike times and the neurons are numbered from 1.

## PSTH

```@shortdocs; canonical=false
psth
```

### Binning spike times

To plot the population rate we pool the spike times from the [raster](#Spike-raster).
The second plot uses wider bins and divides the rate by the number of neurons.

```@example TimeseriesMakie
pooled = reduce(vcat, spikes)

f = Figure(size = (720, 300))

ax = Axis(f[1, 1]; title = "Population rate", xlabel = "Time (s)",
          ylabel = "Spikes / s")
psth!(ax, pooled; binwidth = 0.25)

ax = Axis(f[1, 2]; title = "Per neuron, wider bins", xlabel = "Time (s)")
psth!(ax, pooled; binwidth = 0.5, nneurons = length(spikes))

f
```

If the spike times have units, give `binwidth` a time unit too, e.g. `100u"ms"` with Unitful.

### Fixed bin edges

`psth` starts the first bin at the earliest spike.
To put a bin edge exactly at the stimulus, you can use `hist` and weight each spike by the reciprocal of the bin width.
Suppose the stimulus occurred four seconds into the recording.

```@example TimeseriesMakie
t = pooled .- 4               # seconds relative to a stimulus at 4 s
w = fill(1 / 0.1, length(t))  # 1 / bin width, for a rate in spikes / s
hist(t; bins = -0.5:0.1:1, weights = w)
```

## Rate map

```@shortdocs; canonical=false
ratemap
```

### Spike counts

Let's keep the neurons separate this time.
We'll count the spikes in each 10 ms interval, with one row per neuron.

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

Here `binwidth = 50` averages 50 consecutive columns, so the color gives the mean spike count per sample.
An incomplete final bin is dropped. If you use a `Bool` matrix, you can record at most one spike per neuron per sample.

To show rates in hertz, multiply the counts by the sampling rate of 100 Hz and pass the times in seconds.

```@example TimeseriesMakie
f = Figure(size = (430, 300))
ax = Axis(f[1, 1]; xlabel = "Time (s)", ylabel = "Neuron")
p = ratemap!(ax, (1:1000) ./ 100, S .* 100; binwidth = 50)
Colorbar(f[1, 2], p; label = "Rate (Hz)")
f
```

## Spectrum

```@docs; canonical=false
spectrumplot
```

### Logarithmic axes

[`plotspectrum`](@ref) sets the scales, limits, and labels for a power spectrum.
Pass it a spectrum computed with [`powerspectrum`](../TimeseriesTools/analysis/spectra.md#Power-spectra).

```@example TimeseriesMakie
Random.seed!(7)
t = 0.002:0.002:4
tones = 3 .* sin.(2π .* 10 .* t) .+ 2 .* sin.(2π .* 40 .* t)
x = colorednoise(t; α = 1.2) .+ tones

S = powerspectrum(x)
plotspectrum(S; peaks = 2, pwindow = 5)
```

Use `axis = (; xlabel = "Frequency (Hz)")` to set a label yourself.
`plotspectrum!(ax, S)` keeps any labels you've already set on `ax`.

### Peaks

`peaks = 2` marks the two most [prominent peaks](../TimeseriesTools/analysis/peaks.md#Finding-peaks).
Why did we also set `pwindow = 5`?

In this example the frequencies are 1 Hz apart. The first positive frequency is 1 Hz, so there are only nine samples to the left of the peak at 10 Hz.
The default window requires ten on each side.
You can either shrink the window or use a finer spacing, e.g. `powerspectrum(x, 0.25)`.

With `spectrumplot!` you set up the axes yourself.
Here we label the frequencies of the peaks in one trial and compare them with a summary of ten trials.

```@example TimeseriesMakie
X = cat([colorednoise(t; α = 1.2) .+ tones for _ in 1:10]...; dims = 2)

f = Figure(size = (860, 320))

ax = Axis(f[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Spectral density",
          title = "One trial, peaks marked")
spectrumplot!(ax, S; peaks = 2, pwindow = 5,
              annotate = true, offset = (0, 6))    # labels above peaks

ax = Axis(f[1, 2]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", title = "Ten trials, median and IQR")
spectrumplot!(ax, powerspectrum(X))

f
```

To label both the frequency and the power, pass a pair of formatting functions to `annotate`.

```@example TimeseriesMakie
format = (f -> round(f; digits = 1), y -> round(y; digits = 2))
plotspectrum(S; peaks = 2, pwindow = 5, annotate = format)
```

### Multivariate spectra

In the ten-trial plot the line is the median at each frequency and the band extends from the first to the third quartile.
For a mean with one standard deviation on either side, load `Statistics` and set `average = mean` and `width = x -> 2std(x)`.
The factor of two is needed because the function gives the full width of the band.

On a logarithmic axis, a lower bound at or below zero is drawn at half the smallest positive value in the spectrum.

```@example TimeseriesMakie
Makie.set_theme!() # hide
nothing # hide
```
