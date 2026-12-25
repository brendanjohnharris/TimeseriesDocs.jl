```@meta
CurrentModule = TimeseriesBase
```

# Arrays and dimensions

Time series and spectra are arrays with labeled axes: each sample has its time, and each variable can
have a name. You can select data by these labels, replace them, and add axes, for example for space or
for repeated trials.

## Selection by label

The labels along a dimension are called its *lookup*: for a series, the time points. An ordinary index
counts samples, while a *selector* finds them by their labels:

```@example arrays
using TimeseriesTools
x = Timeseries(10:19, 0.0:0.5:4.5)
x[3],                # the third sample
x[𝑡 = At(3.0)],      # the sample at time 3
x[𝑡 = Near(2.1)]     # the sample nearest to time 2.1
```

An interval, written with two dots, selects a range of times:

```@example arrays
x[𝑡 = 2 .. 3]        # from time 2 to time 3
```

To type `𝑡`, enter `\itt` and press Tab, in the REPL or in an editor with Julia support. A plain `t`
is a different name.

## Dimensions

Each further axis is another dimension. A series with three variables has one row for each time and one
column for each variable:

```@example arrays
y = Timeseries(rand(10, 3), 𝑡(0.0:0.1:0.9), Var(1:3))
dims(y)
```

`TimeseriesTools` exports these dimensions. The last column shows what to enter, followed by Tab as for
`𝑡`:

| Dimension | Axis | Typed as |
|:---|:---|:---|
| [`𝑡`](@ref) | Time | `\itt` |
| [`𝑥`](@ref), [`𝑦`](@ref), [`𝑧`](@ref) | Space | `\itx`, `\ity`, `\itz` |
| [`𝑓`](@ref) | Frequency | `\itf` |
| [`Log𝑓`](@ref), [`Log10𝑓`](@ref) | Logarithm of the frequency | `Log\itf`, `Log10\itf` |
| [`Var`](@ref) | Variables of a series | `Var` |
| [`Obs`](@ref) | Repeated observations, such as trials | `Obs` |

- An array is a time series only if `𝑡` is its *first* dimension. If `𝑡` comes later, use
  `permutedims`.
- Give one index for each dimension. A single index into a matrix, such as `y[1:3]`, returns a plain
  vector without labels.

## New labels

[`relabel`](@ref) replaces the labels of a dimension and leaves the data in place, so the first new
label names the first slice, here the first column:

```@example arrays
z = Timeseries([1 2; 3 4; 5 6], 1:3, Var([:b, :a]))
relabel(z, Var => [:left, :right])
```

`set`, from `DimensionalData`, takes the same arguments, but can reorder the data when the new labels
sort differently from the old ones. Here `set` swaps the two columns:

```@example arrays
set(z, Var => [:left, :right])
```

`relabel` is new in version 0.3.1 of `TimeseriesBase`, which `TimeseriesTools` loads.

## The array type

Time series and spectra share one type, [`ToolsArray`](@ref), which extends the arrays of
[`DimensionalData.jl`](https://github.com/rafaqz/DimensionalData.jl). The time-series and spectrum types
are names for a `ToolsArray` with a particular first dimension:

```@example arrays
x isa AbstractToolsArray, x isa AbstractTimeseries
```

- A `ToolsArray` stays a `ToolsArray` under indexing, `eachcol`, broadcasting, and reductions.
- Selectors, `dims`, `lookup`, `set`, `rebuild`, broadcasting, and reductions work as they do for a
  `DimArray`, the array type of `DimensionalData`. See the
  [DimensionalData documentation](https://rafaqz.github.io/DimensionalData.jl/stable/).

## Other dimensions

You can define a dimension of your own, for example for depth. To label a matrix that you already have, pass
it to `ToolsArray` with one dimension per axis:

```@example arrays
DimensionalData.@dim Depth ToolsDim "Depth"
ToolsArray([1 2; 3 4; 5 6], (Depth([10, 20, 30]), Var([:a, :b])))
```

The new dimension is a [`ToolsDimension`](@ref), as are all dimensions in the table above. An array made
from dimensions alone, such as `rand(𝑡(1:10), Var(1:3))`, is a `ToolsArray` if at least one of them is a
`ToolsDimension`. With only `Dim{:name}` dimensions, the generic ones of `DimensionalData`, the result is
a plain `DimArray`.

## Reference

```@docs
AbstractToolsArray
ToolsArray
ToolsDimension
ToolsDim
𝑡
𝑥
𝑦
𝑧
𝑓
Log𝑓
Log10𝑓
Var
Obs
relabel
```
