```@meta
CurrentModule = TimeseriesBase
```

# Arrays and dimensions

`TimeseriesTools` extends [`DimensionalData.jl`](https://github.com/rafaqz/DimensionalData.jl)
with a custom array type, [`ToolsArray`](@ref), and a set of canonical
[`ToolsDimension`](@ref)s. The time-series and spectrum types are names for a `ToolsArray` with a
particular first dimension, and a `ToolsArray` stays one under indexing, `eachcol`, broadcasting,
and reductions.

```@example arrays
using TimeseriesTools
x = Timeseries(10:19, 0.0:0.5:4.5)
x isa AbstractToolsArray, x isa AbstractTimeseries
```

Each dimension has a *lookup*, which holds its labels: here, the time points. An ordinary index counts
samples, while a *selector* finds them by their labels:

```@example arrays
x[3], x[𝑡 = At(3.0)], x[𝑡 = Near(2.1)]    # the third sample, at time 3, and nearest to time 2.1
```

```@example arrays
x[𝑡 = 2 .. 3]                              # from time 2 to time 3
```

Give one index for each dimension: a single index into a matrix, such as `y[1:3]`, returns a plain
vector without labels. Selectors, `dims`, `lookup`, `set`, `rebuild`, broadcasting, and reductions all
work as they do for a `DimArray`, and are documented in
[DimensionalData.jl](https://rafaqz.github.io/DimensionalData.jl/stable/).

## Canonical dimensions

The exported `ToolsDimension`s are spatial axes ([`𝑥`](@ref), [`𝑦`](@ref), [`𝑧`](@ref)),
time ([`𝑡`](@ref)), frequency ([`𝑓`](@ref), [`Log𝑓`](@ref), [`Log10𝑓`](@ref)),
generic-variable ([`Var`](@ref)), and observation ([`Obs`](@ref)).

To type `𝑡`, enter `\itt` and press Tab, in the REPL or in an editor with Julia support. Likewise,
enter `\itf` for `𝑓`, and `\itx`, `\ity`, or `\itz` for the spatial axes. A plain `t` is a different
name.

```@example arrays
y = Timeseries(rand(10, 3), 𝑡(0.0:0.1:0.9), Var(1:3))
dims(y)
```

## Changing labels

[`relabel`](@ref) replaces the labels of a dimension and leaves the data in place, so the first
label names the first slice:

```@example arrays
z = Timeseries([1 2; 3 4; 5 6], 1:3, Var([:b, :a]))
relabel(z, Var => [:left, :right])
```

!!! compat "TimeseriesBase 0.3.1"
    `relabel` is new in version 0.3.1 of `TimeseriesBase`, which `TimeseriesTools` loads.

`DimensionalData.set` takes the same arguments but can reorder the data when the new labels sort
differently from the old ones. Here it swaps the two columns:

```@example arrays
set(z, Var => [:left, :right])
```

## Other dimensions

To define another `ToolsDimension`:

```julia
DimensionalData.@dim NewDim ToolsDim "NameOfNewDim"
```

An array made from dimensions alone, such as `rand(𝑡(1:10), Var(1:3))`, is a `ToolsArray` if at least
one of them is a `ToolsDimension`. With only `Dim{:name}` dimensions, it is a plain `DimArray`. To be a
time series, an array needs `𝑡` as its *first* dimension; use `permutedims` if it comes later.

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
