```@meta
CurrentModule = TimeseriesMakie
```

# TimeseriesMakie

[TimeseriesMakie](https://github.com/brendanjohnharris/TimeseriesMakie.jl) adds plot types to [Makie](https://github.com/MakieOrg/Makie.jl).
For example, you can plot the columns of a matrix as separate traces or use them as the coordinates of a path.

## Installation

You'll need Julia 1.11 or later and a Makie backend to draw the figures.
We'll use CairoMakie here, together with TimeseriesTools and Unitful for the examples with labeled arrays.

```julia
using Pkg
Pkg.add(["TimeseriesMakie", "CairoMakie", "TimeseriesTools", "Unitful"])
```

## Recipes

Let's draw a spiral. We'll start with a line plot.

```@example paths
using TimeseriesMakie, CairoMakie
t = 0:0.1:6π
x = t .* cos.(t)
y = t .* sin.(t)
lines(x, y)
```

Which end did we start at? To show the direction, we can let the line fade out toward the older points.
Just replace `lines` with [`trail`](recipes.md#Trail).

```@example paths
trail(x, y)
```

These plot types are called *recipes*. See [Recipes](recipes.md) for examples and the [reference](reference.md) for their attributes.

## Plotting time series

Once you load `TimeseriesTools`, you can pass a [time series](../TimeseriesTools/base/timeseries.md) directly to `plot`.
Let's take the x coordinate of our spiral and plot it against time.

```@example paths
using TimeseriesTools, Unitful
X = Timeseries(x, t * u"s"; name = "x coordinate")
plot(X; axislegend = false)
```

Makie gets the times from `X`. For a vector, `plot` chooses `lines`.
For a matrix it chooses `heatmap`. You can also draw each column separately with [`traces`](recipes.md#Traces).

```@example paths
XY = Timeseries(hcat(x, y), t, Var([:x, :y]))
traces(XY; spacing = :even)
```

For three-dimensional arrays `plot` chooses `volume`. Use a backend that can draw volumes, such as GLMakie or WGLMakie.

### Series with units

For one variable, `lines`, `kinetic`, `trail`, and `trajectory` accept series with units.
`trajectory` drops the units. For a [spectrum](recipes.md#Spectrum) with frequencies in `s^-1` or `ms^-1`, use `plotspectrum`.
The default axis conversion in `lines`, `plot`, and `spectrumplot` can fail for these units.

To plot a path in three dimensions with `trajectory`, `trail`, or `shadows`, remove units from the coordinates first.
For instance, here we follow a random walk in space.

```@example paths
using Random
Random.seed!(17) # hide
t = (0.05:0.05:10)u"s"
positions = cumsum(randn(200, 3); dims = 1)u"m"
walk = Timeseries(positions, t, Var([:x, :y, :z]))
trajectory(ustripall(walk))
```

Use [`ustripall`](../TimeseriesTools/base/unitful.md#Removing-and-restoring-units) for a heatmap as well if only the dimension labels have units.
