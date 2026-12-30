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

A call to `trajectory(x, y)` creates a figure. To draw the same path on an existing axis `ax`, use `trajectory!(ax, x, y)`.
The other [recipes](index.md#Recipes) follow the same convention.

```@example TimeseriesMakie
using TimeseriesMakie, CairoMakie, TimeseriesTools, Random
```

The figures use the [Foresight](https://github.com/brendanjohnharris/Foresight.jl) theme, so the colors differ from the Makie defaults.

## Trajectory

In this example the path spirals inward from the rim to the center.
With each step the angle changes by the same amount, but the distance between consecutive points decreases.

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

By default, `trajectory` colors the line by the distance between consecutive points (upper left).
The longest steps are blue, on the outer turn. For equally spaced samples, this distance is proportional to speed.

With `color = :time` (upper right), blue marks the end of the path, at the center.
The color follows the sample index even when the time steps vary.

```@shortdocs; canonical=false
trajectory
```

## Shadows

`shadows!` projects a path in three dimensions onto the panes of an `Axis3`.
To align each projection with a pane, pass the same `limits` to the axis and the recipe.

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

The projection onto the floor recovers the original spiral in the `xy` plane.
If you rotate the axis, use `swapshadows` to move a projection to the opposite pane.
For example, `swapshadows = (true, true, true)` moves the spiral from the floor to the top.

```@shortdocs; canonical=false
shadows
```

## Traces

`traces(x, y, Z)` draws each column of `Z` against `x`.
Here the columns are five sine waves. The color of each line gives the phase shift, stored in `y`.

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

In the left panel the five curves overlap. With `spacing = :even` (middle), each curve is shifted down by the same amount relative to the preceding one.
The first column, in red, is at the top.

With `spacing = :close` (right), the red curve is at the bottom.
The shift between adjacent curves is the smallest upward displacement that prevents them from crossing.
In both panels, `offset = 1.5` multiplies the shifts by 1.5 to leave a gap.
At the default `spacing = 0`, changing `offset` has no effect.

If traces with different means still overlap, center each column first.
A `NaN` leaves a gap only in the affected trace.

For a [multivariate time series](index.md#Plotting-time-series), `traces(X)` uses the variable labels in place of `y`.
With nonnumeric labels such as `:a` and `:b`, the colors follow the column numbers.
Use `traces(X; linecolor = :blue)` for a single color.

```@shortdocs; canonical=false
traces
```

## Trail

`trail` shows the direction of motion along a path by increasing the opacity from the first point to the last.
The path is the inward spiral from [Trajectory](#Trajectory).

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

The default trail is darkest at the center (upper left), where the spiral ends.
The upper right panel also uses the point index to select a color from the colormap.

With `alpha = i -> i^3`, the outer turns are fainter (lower left).
The function receives the point index and `trail` rescales the resulting values to the interval from 0 to 1.
To draw only the last 100 points (lower right), set `n_points = 100`.

### Animation

For an animation, store the points in an `Observable`.
Each update redraws the trail. The first point initializes the trail, so the video starts by adding the second point.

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

```@shortdocs; canonical=false
trail
```

## Kinetic

`kinetic` varies the line width along a curve, narrowing the line at tight turns and where two parts of the curve approach each other.

```@example TimeseriesMakie
x = -π:0.1:π
kinetic(x, sin.(x))
```

A single cycle of the sine wave fits at full width.
The next two signals have faster oscillations. The first is a chirp, whose frequency increases from 1 to 25 Hz in one second.
In the second, a 45 Hz burst is superimposed on a 1.5 Hz tone.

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

The line narrows toward the end of the chirp. In the lower panel the narrowest part is the burst at 0.5 s.

### Line width

The default, `linewidth = :curv`, takes the spacing between cycles into account.
To vary the width with one coordinate, set `linewidth` to `:x` or `:y`.
A number gives a constant width in pixels. A vector of widths raises an error.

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

With `:x`, the line widens from left to right until the last cycles merge.
With `:y`, the line is widest at the highest peak and narrowest at the deepest trough.

The first three panels use `basewidth = 1.5`, which gives widths from 0.375 to 10.5 pixels.
To set the range directly, use e.g. `widthrange = (1, 11)`.
Only the points determine the axis limits, so a thick line can be clipped at the edge.

### Dense passages

At each point, `:curv` estimates the radius of the largest disk tangent to the curve that contains no other part of the curve.
The radius is measured in pixels, so zooming in on a dense part of the curve can widen the line.

For the same burst, we vary the fraction of the available diameter that the line fills (`crowding`) and the rate at which the width can change (`taper`).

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

At `crowding = 1` parallel lines can touch.
The burst is still narrow (upper right) since the tight turns also limit the width.

`taper` limits the relative change in width per pixel along the curve.
With `taper = 0.005` the line begins to narrow well before the burst (lower left).
At `0.2` the line returns to full width almost immediately after the burst (lower right).

### Drawing method

On CairoMakie, the default `geometry = :auto` draws a continuous line (`:mesh`).
With `:segments`, each segment between neighboring points has a constant width.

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

The width changes in steps along the smooth curve (upper right).
Where the ends of adjacent segments overlap, the joins appear darker, particularly at sharp corners and along the translucent spiral.
Use `:mesh` for a continuous taper or to specify a color at each point.

```@shortdocs; canonical=false
kinetic
```

## Spike raster

A spike raster shows one row per neuron, with a marker at each spike time.
The simulated recording contains 10 s of activity from 40 neurons. Background firing rates range from 2 to 20 Hz.
The intervals between background spikes are exponentially distributed.
We add a burst of spikes centered at 4 s.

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

The burst appears as a vertical band in all three panels.
The left panel keeps the neurons in the order of their spike-time vectors.
In the middle, `sortby = :rate` places the neurons with the most spikes at the top.

A function passed to `sortby` takes the vector of spike times for each neuron and returns a sorting key.
With `first` as the function, the neuron that fired first is at the bottom (right).

### Spike trains

If the spike times have units, convert each vector to a [spike train](../TimeseriesTools/analysis/spiketrains.md) before plotting.
The same conversion works for the unitless times in `spikes`.

```@example TimeseriesMakie
trains = spiketrain.(spikes)
spikeraster(trains)
```

The rows are again in the original order.
A vector of plain vectors with units gives an error. To plot such a vector `v` without units, use `spikeraster(ustripall.(v))`.

For a `Bool` matrix, use one row per neuron and one column per time point, with `true` at each spike.
With `TimeseriesTools` loaded, a labeled matrix can have the dimensions in either order.
`spikeraster`, `psth`, and `ratemap` then read the times from the `𝑡` dimension, even when the times have units.
The raster and rate map number the neurons from 1 regardless of their labels.

```@shortdocs; canonical=false
spikeraster
```

## PSTH

A peri-stimulus time histogram (PSTH) gives the firing rate in successive time bins.
For the population rate, pool the spike times of the 40 neurons from the [raster](#Spike-raster) into one vector.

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

The population rate exceeds 2000 spikes per second in the two 0.25 s bins around the burst (left).
The right panel uses 0.5 s bins and divides the rate by the number of neurons (`nneurons = 40`).

`psth` also accepts a single spike train. For several trains use `psth(reduce(vcat, spiketimes.(trains)))`.
If the spike times have units, give `binwidth` a unit of time too, e.g., `100u"ms"` with `Unitful` loaded.

### Fixed bin edges

The first bin in `psth` starts at the earliest spike, so a stimulus can fall inside a bin.
To place an edge at the stimulus, use the Makie histogram `hist`.
Here we assume a stimulus at 4 s. Subtract 4 s from each spike time and weight each spike by the reciprocal of the bin width.

```@example TimeseriesMakie
t = pooled .- 4               # seconds relative to a stimulus at 4 s
w = fill(1 / 0.1, length(t))  # 1 / bin width, for a rate in spikes / s
hist(t; bins = -0.5:0.1:1, weights = w)
```

The two highest bars lie on either side of zero.
Each bar gives the population rate in spikes per second over a 0.1 s interval.

```@shortdocs; canonical=false
psth
```

## Rate map

To estimate the firing rate of each neuron separately, count the [spikes](#Spike-raster) in 10 ms intervals.
Each row of `S` contains the counts for one neuron.
Use a `Bool` matrix only if each neuron fires at most once per interval.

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

Most of the counts are zero (left).
With `binwidth = 50`, each cell in the right panel gives the mean count per sample over 50 consecutive columns, or 0.5 s.
`ratemap` discards an incomplete final bin.

For rates in hertz, multiply the counts by the sampling rate of 100 Hz.
Pass the sample times in seconds to label the horizontal axis.

```@example TimeseriesMakie
f = Figure(size = (430, 300))
ax = Axis(f[1, 1]; xlabel = "Time (s)", ylabel = "Neuron")
p = ratemap!(ax, (1:1000) ./ 100, S .* 100; binwidth = 50)
Colorbar(f[1, 2], p; label = "Rate (Hz)")
f
```

During the burst at 4 s, some neurons fire at more than 60 Hz.

```@shortdocs; canonical=false
ratemap
```

## Spectrum

Load `TimeseriesTools` to plot a power spectrum.
[`plotspectrum`](@ref) sets logarithmic scales, limits, and axis labels.
Pass a [power spectrum](../TimeseriesTools/analysis/spectra.md#Power-spectra) as the argument, since `plotspectrum(x)` fails for a time series.

```@example TimeseriesMakie
Random.seed!(7)
t = 0.002:0.002:4
tones = 3 .* sin.(2π .* 10 .* t) .+ 2 .* sin.(2π .* 40 .* t)
x = colorednoise(t; α = 1.2) .+ tones

S = powerspectrum(x)
plotspectrum(S; peaks = 2, pwindow = 5)
```

The two peaks correspond to the 10 and 40 Hz tones. The colored noise contributes more power at low frequencies.

To specify an axis label, use `axis = (; xlabel = "Frequency (Hz)")`.
If you have already labeled an axis, `plotspectrum!(ax, S)` keeps those labels.
For other scales, use [`spectrumplot`](@ref) or `spectrumplot!`.

### Peaks

`peaks = 2` marks the two most [prominent peaks](../TimeseriesTools/analysis/peaks.md#Finding-peaks).
Each peak must be the largest value within `pwindow` samples on either side.

Here the frequencies are 1 Hz apart and the search starts at 1 Hz, so only nine samples precede the peak at 10 Hz.
The default window requires ten on each side and would miss the first peak.
Use a smaller window (`pwindow = 5` above) or a finer frequency spacing, e.g., `powerspectrum(x, 0.25)`.

To label the peaks with both frequency and spectral density, pass two formatting functions to `annotate`.

```@example TimeseriesMakie
format = (f -> round(f; digits = 1), y -> round(y; digits = 2))
plotspectrum(S; peaks = 2, pwindow = 5, annotate = format)
```

The first number in each label gives the frequency in hertz. For the frequency alone, set `annotate = true`.

### Multivariate spectra

To compare one trial with ten repetitions, store each repetition in a column of `X`.
The tones are the same in every trial, with a different sample of colored noise in each.
Set up each panel with `Axis` and draw the spectrum with `spectrumplot!`.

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

Both peaks in the single trial (left) are present in the median spectrum (right).
The shaded band gives the interquartile range (IQR) across trials at each frequency.

For a mean with one standard deviation on either side, load `Statistics` and set `average = mean` and `width = x -> 2std(x)`.
The factor of two gives the full width of the band.
On a logarithmic axis, a nonpositive lower bound is drawn at half the smallest positive value in the data or the plotted line.

```@docs; canonical=false
spectrumplot
```

```@example TimeseriesMakie
Makie.set_theme!() # hide
nothing # hide
```
