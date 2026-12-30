```@meta
CurrentModule = TimeseriesBase
```

# Arrays and dimensions

A [time series](timeseries.md) has a label for each sample, the time at which the measurement was taken.
The labels along a dimension form its *lookup*.

## Selection by label

Use an integer to select a sample by position or a selector such as `At` to find a sample by time.
In the Julia REPL, type `\itt` and press Tab to enter the time dimension [`𝑡`](@ref).
Plain `t` is a different name.

```@example arrays
using TimeseriesTools
x = Timeseries(10:19, 0.0:0.5:4.5)
x[3],                # the third sample
x[𝑡 = At(3.0)],      # the sample at time 3
x[𝑡 = Near(2.1)]     # the sample nearest to time 2.1
```

The third sample has value 12. Time 3 falls on the seventh sample, with value 16.
`Near` selects the sample closest to time 2.1, here the one at time 2.

To select a range of times, give the two limits of an interval.

```@example arrays
x[𝑡 = 2 .. 3]        # from time 2 to time 3
```

The interval includes both endpoints, so the result contains the samples at times 2, 2.5, and 3.

## Dimensions

In a matrix, each row corresponds to a time and each column can represent a variable.
Use `Var` to label the columns and `dims` to retrieve both dimensions.

```@example arrays
y = Timeseries(rand(10, 3), 𝑡(0.0:0.1:0.9), Var(1:3))
dims(y)
```

To keep the labels on the first three rows, use `y[1:3, :]`.
A single index, as in `y[1:3]`, gives a plain vector.

`TimeseriesTools` exports the following dimensions. Press Tab after each backslash command.

| Dimension | Labels | Input |
|:---|:---|:---|
| [`𝑡`](@ref) | Times | `\itt` |
| [`𝑥`](@ref), [`𝑦`](@ref), [`𝑧`](@ref) | Positions | `\itx`, `\ity`, `\itz` |
| [`𝑓`](@ref) | Frequencies | `\itf` |
| [`Log𝑓`](@ref), [`Log10𝑓`](@ref) | Logarithms of frequencies | `Log\itf`, `Log10\itf` |
| [`Var`](@ref) | Variables | `Var` |
| [`Obs`](@ref) | Repeated observations, such as trials | `Obs` |

## New labels

[`relabel`](@ref) changes the labels without moving the data.
For example, assign the names `:left` and `:right` to two columns labeled `:b` and `:a`.

```@example arrays
z = Timeseries([1 2; 3 4; 5 6], 1:3, Var([:b, :a]))
relabel(z, Var => [:left, :right])
```

The first column, now labeled `:left`, still starts with 1.
The order of the labels matters when making the same change with `DimensionalData.set`.

```@example arrays
set(z, Var => [:left, :right])
```

Here `set` swaps the columns because the old labels were in reverse alphabetical order and the new labels are in alphabetical order.
The column labeled `:left` now starts with 2.

`relabel` requires `TimeseriesBase` 0.3.1 or later.

## The array type

Time series and [spectra](spectra.md) use the same array type, [`ToolsArray`](@ref).
Both support the selectors, broadcasting, and reductions of [DimensionalData.jl](https://rafaqz.github.io/DimensionalData.jl/stable/).
The type `AbstractToolsArray` includes both, whereas `AbstractTimeseries` includes only the arrays with time as the first dimension.

```@example arrays
x isa AbstractToolsArray, x isa AbstractTimeseries
```

Both results are `true`, so `x` is a time series.
If time runs along another dimension, use `permutedims` to put time first.

## Other dimensions

Define a new dimension with `DimensionalData.@dim`.
For example, to label the rows of a matrix by depth, pass `Depth` as the first dimension to `ToolsArray`.

```@example arrays
DimensionalData.@dim Depth ToolsDim "Depth"
ToolsArray([1 2; 3 4; 5 6], (Depth([10, 20, 30]), Var([:a, :b])))
```

`Depth` and all the dimensions in the table belong to [`ToolsDimension`](@ref).
A call such as `rand(𝑡(1:10), Var(1:3))` returns a `ToolsArray` if at least one dimension is a `ToolsDimension`.
With only generic `Dim{:name}` dimensions, `rand` returns a `DimArray`.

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
