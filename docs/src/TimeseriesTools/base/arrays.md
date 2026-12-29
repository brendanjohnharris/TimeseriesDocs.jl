```@meta
CurrentModule = TimeseriesBase
```

# Arrays and dimensions

Each dimension of a [time series](timeseries.md) or a [spectrum](spectra.md) has a set of labels called a *lookup*.
On the time dimension `𝑡`, for example, the labels are the times at which you made your measurements.

## Selection by label

How do we select the measurement at time 3? Let's compare it with the third measurement.

```@example arrays
using TimeseriesTools
x = Timeseries(10:19, 0.0:0.5:4.5)
x[3],                # the third sample
x[𝑡 = At(3.0)],      # the sample at time 3
x[𝑡 = Near(2.1)]     # the sample nearest to time 2.1
```

The third sample has value `12`, while at time 3 we measured `16`.
The selectors `At` and `Near` look up a time, either exactly or by finding the closest sample.
You can also select an interval, including both endpoints.

```@example arrays
x[𝑡 = 2 .. 3]        # from time 2 to time 3
```

!!! info
    To enter `𝑡` in the Julia REPL, type `\itt` and press Tab. The plain letter `t` is a different name.

## Dimensions

With several variables, you can label the columns as well. `dims` gives you the two dimensions in the order they appear in the array.

```@example arrays
y = Timeseries(rand(10, 3), 𝑡(0.0:0.1:0.9), Var(1:3))
dims(y)
```

Use `y[1:3, :]` for the first three rows. A single index, as in `y[1:3]`, gives you a plain vector and you lose the labels.

`TimeseriesTools` exports the following dimensions. Press Tab after the backslash commands.

| Dimension | Labels | Input |
|:---|:---|:---|
| [`𝑡`](@ref) | Times | `\itt` |
| [`𝑥`](@ref), [`𝑦`](@ref), [`𝑧`](@ref) | Positions | `\itx`, `\ity`, `\itz` |
| [`𝑓`](@ref) | Frequencies | `\itf` |
| [`Log𝑓`](@ref), [`Log10𝑓`](@ref) | Log frequencies | `Log\itf`, `Log10\itf` |
| [`Var`](@ref) | Variables | `Var` |
| [`Obs`](@ref) | Repeated observations, e.g. trials | `Obs` |

## New labels

Suppose you know that your first channel was on the left and the second on the right.
You can give them more descriptive names with [`relabel`](@ref) (TimeseriesBase 0.3.1 or later).

```@example arrays
z = Timeseries([1 2; 3 4; 5 6], 1:3, Var([:b, :a]))
relabel(z, Var => [:left, :right])
```

Notice that the column starting with `1` is now labeled `:left`.
Compare this with `set` from [DimensionalData](https://rafaqz.github.io/DimensionalData.jl/stable/).

```@example arrays
set(z, Var => [:left, :right])
```

The old labels were in reverse alphabetical order and the new ones are in alphabetical order.
`set` swaps the columns in this case. `relabel` always leaves them in place.

## The array type

A [`ToolsArray`](@ref) is a DimensionalData array. Its first dimension determines whether it's a time series or a spectrum.

```@example arrays
x isa AbstractToolsArray, x isa AbstractTimeseries
```

If the time dimension comes later in an array, you can use `permutedims` to put it first.

## Other dimensions

You can define your own dimensions with `DimensionalData.@dim`. For example, here's how to label the rows of a matrix by depth.

```@example arrays
DimensionalData.@dim Depth ToolsDim "Depth"
ToolsArray([1 2; 3 4; 5 6], (Depth([10, 20, 30]), Var([:a, :b])))
```

`Depth` and the dimensions above all belong to [`ToolsDimension`](@ref).
If you pass at least one of these to `rand`, e.g. `rand(𝑡(1:10), Var(1:3))`, you get a `ToolsArray`.
With only generic `Dim{:name}` dimensions you get a `DimArray`.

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
