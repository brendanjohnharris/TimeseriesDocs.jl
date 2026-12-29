```@meta
CurrentModule = TimeseriesMakie
```

# [TimeseriesMakie](https://github.com/brendanjohnharris/TimeseriesMakie.jl)

`TimeseriesMakie` adds plots for time series, spike trains, and spectra to [Makie](https://github.com/MakieOrg/Makie.jl).
For example, two time series can represent the coordinates of a path or form two traces on the same time axis.

## Installation

Install `TimeseriesMakie` with a Makie backend to draw the figures, such as `CairoMakie`, `GLMakie`, or `WGLMakie`.
The examples use Julia 1.11 or later, with [TimeseriesTools](../TimeseriesTools/index.md) for labeled arrays and `Unitful` for units.

```julia
using Pkg
Pkg.add(["TimeseriesMakie", "CairoMakie", "TimeseriesTools", "Unitful"])
```

## Recipes

A Makie *recipe* defines a type of plot.
For example, `lines` joins successive points on a spiral.

```@example paths
using TimeseriesMakie, CairoMakie
t = 0:0.1:6π
x = t .* cos.(t)
y = t .* sin.(t)
lines(x, y)
```

The line shows the shape of the spiral. To show the direction of motion as well, use `trail`.

```@example paths
trail(x, y)
```

The spiral starts at the center, where the line is almost transparent, and ends on the outer turn.

Each recipe below links to an example. The [reference](reference.md) lists the attributes (keywords) of each plot.

| Input | Recipe | Plot |
|:---|:---|:---|
| Two or three coordinates | [`trajectory`](recipes.md#Trajectory) | Path colored by step length, sample index, or a vector of values |
| Three coordinates | [`shadows`](recipes.md#Shadows) | Projections onto the axis panes |
| Two or three coordinates | [`trail`](recipes.md#Trail) | Path that fades toward the first point |
| Two coordinates | [`kinetic`](recipes.md#Kinetic) | Line that narrows at tight turns and near other parts of the curve |
| Matrix and coordinates | [`traces`](recipes.md#Traces) | One line per column, optionally stacked |
| Spike times by neuron | [`spikeraster`](recipes.md#Spike-raster) | One marker per spike, one row per neuron |
| Pooled spike times | [`psth`](recipes.md#PSTH) | Peri-stimulus time histogram |
| Spike counts or rates by neuron and time | [`ratemap`](recipes.md#Rate-map) | Heatmap of counts or rates |
| Spectrum | [`plotspectrum`](recipes.md#Spectrum) | Power against frequency on logarithmic axes |
| Spectrum | [`spectrumplot`](recipes.md#Spectrum) | Power against frequency on custom axes |

## Plotting time series

Load `TimeseriesTools` to plot a labeled array (`ToolsArray`) or to use either spectrum plot.
Here we take the first coordinate of the spiral as a [time series](../TimeseriesTools/base/timeseries.md), with one sample every 0.1 s.

```@example paths
using TimeseriesTools, Unitful
X = Timeseries(x, t * u"s"; name = "x coordinate")
plot(X; axislegend = false)
```

`plot` reads the sample times from `X`. The amplitude increases with each turn of the spiral.

For a vector, `plot` draws a line. For a matrix, the default is a heatmap.
To draw one line per column, pass the matrix as a multivariate time series to `traces`.

```@example paths
XY = Timeseries(hcat(x, y), t, Var([:x, :y]))
traces(XY; spacing = :even)
```

The upper trace is the same `x` coordinate. The lower trace shows `y`, shifted down to separate the two curves.

For a three-dimensional array, `plot` calls `volume`. Use `GLMakie` or `WGLMakie` for volumes, since `CairoMakie` cannot draw them.

### Series with units

For a single variable, `plot`, `lines`, `kinetic`, and `trail` show units on the axes.
`trajectory` also plots the variable against time, but drops the units.
Use `traces` to show the units of several variables.

For three variables, `trajectory`, `trail`, and `shadows` use the columns as spatial coordinates.
If the positions have units, these calls fail unless you remove the units first with [`ustripall`](../TimeseriesTools/base/unitful.md#Removing-and-restoring-units).

```@example paths
using Random
Random.seed!(17) # hide
t = (0.05:0.05:10)u"s"
positions = cumsum(randn(200, 3); dims = 1)u"m"
walk = Timeseries(positions, t, Var([:x, :y, :z]))
trajectory(ustripall(walk))
```

The coordinates of the random walk are still in meters, although the axis labels omit the unit.
Color indicates the distance traveled in each 0.05 s step.

Use `ustripall` before calling `plot` on a matrix if only the dimension labels have units.
Otherwise the heatmap can fail.

For a spectrum with units, use [`plotspectrum`](@ref).
With sample times in seconds or milliseconds, `powerspectrum` gives frequencies in `s^-1` or `ms^-1`.
For a single spectrum, the default axis conversion in `plot`, `lines`, and `spectrumplot` fails with these units, but works with `Hz` and `kHz`.

To display exponents as superscripts (e.g., `m²`), set `ENV["UNITFUL_FANCY_EXPONENTS"] = true`.
