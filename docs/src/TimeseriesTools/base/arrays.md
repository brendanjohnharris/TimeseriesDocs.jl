```@meta
CurrentModule = TimeseriesBase
```

# Arrays and dimensions

A time series is a labeled array, so you can index each sample by position or by time.

## Selection by label

The time points form the *lookup* of the time dimension [`𝑡`](@ref).
Here the third sample is at time 1, whereas `At(3.0)` selects the seventh sample.

```@example arrays
using TimeseriesTools
x = Timeseries(10:19, 0.0:0.5:4.5)
x[3],                # the third sample
x[𝑡 = At(3.0)],      # the sample at time 3
x[𝑡 = Near(2.1)]     # the sample nearest to time 2.1
```

An interval includes both endpoints.

```@example arrays
x[𝑡 = 2 .. 3]        # from time 2 to time 3
```

Type `\itt` followed by Tab for `𝑡`. Plain `t` is a different identifier.

## Dimensions

Time is the first dimension of a [time series](timeseries.md). In a matrix, each column can
represent a variable, with the column labels stored in `Var`.

```@example arrays
y = Timeseries(rand(10, 3), 𝑡(0.0:0.1:0.9), Var(1:3))
dims(y)
```

`TimeseriesTools` exports the following dimensions.

| Dimension | Axis | Typed as |
|:---|:---|:---|
| [`𝑡`](@ref) | Time | `\itt` |
| [`𝑥`](@ref), [`𝑦`](@ref), [`𝑧`](@ref) | Space | `\itx`, `\ity`, `\itz` |
| [`𝑓`](@ref) | Frequency | `\itf` |
| [`Log𝑓`](@ref), [`Log10𝑓`](@ref) | Logarithm of the frequency | `Log\itf`, `Log10\itf` |
| [`Var`](@ref) | Variables of a series | `Var` |
| [`Obs`](@ref) | Repeated observations, such as trials | `Obs` |

Use `permutedims` if time runs along another dimension. To retain the labels when indexing a
matrix, index both dimensions, since linear indexing (`y[1:3]`) gives a plain vector.

## New labels

[`relabel`](@ref) replaces labels without moving the data. Here `:left` names the column previously
labeled `:b`.

```@example arrays
z = Timeseries([1 2; 3 4; 5 6], 1:3, Var([:b, :a]))
relabel(z, Var => [:left, :right])
```

`DimensionalData.set` can reorder the data when the sort order of the labels changes.
In this example `set` swaps the columns, so `:left` names the original `:a` column.

```@example arrays
set(z, Var => [:left, :right])
```

`relabel` requires `TimeseriesBase` 0.3.1 or later.

## The array type

Time series and [spectra](spectra.md) share the [`ToolsArray`](@ref) type and differ in
their first dimension. Both support the selectors, broadcasting, and reductions of
[DimensionalData.jl](https://rafaqz.github.io/DimensionalData.jl/stable/).

```@example arrays
x isa AbstractToolsArray, x isa AbstractTimeseries
```

## Other dimensions

To label an existing matrix by depth and variable, define a depth dimension and pass both
dimensions to `ToolsArray`.

```@example arrays
DimensionalData.@dim Depth ToolsDim "Depth"
ToolsArray([1 2; 3 4; 5 6], (Depth([10, 20, 30]), Var([:a, :b])))
```

Like `Var`, `Depth` is a [`ToolsDimension`](@ref). A constructor such as `rand(𝑡(1:10), Var(1:3))`
returns a `ToolsArray` if any dimension is a `ToolsDimension`, or a `DimArray` if all are
generic `Dim{:name}` dimensions.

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
