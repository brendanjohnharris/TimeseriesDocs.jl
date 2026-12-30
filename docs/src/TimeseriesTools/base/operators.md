```@meta
CurrentModule = TimeseriesBase
```

# Shift operators

A lag or lead moves the values of a series along the time axis.
A time shift moves the axis itself.

| Shift | Operator | Julia input |
|:---|:---|:---|
| Lag | [`ℬ`](@ref) | `\scrB` |
| Lead | [`ℒ`](@ref) | `\scrL` |
| Time shift | [`𝒯`](@ref) | `\scrT` |

`TimeseriesTools` exports all three operators.
To enter an operator in Julia, type the command in the last column and press Tab.

## Lag and lead

The backshift operator `ℬ` moves each value to the next sample by default.
The values must be writable, so use `collect` to convert a range to a vector.

```@example ops
using TimeseriesTools
x = Timeseries(collect(1.0:5.0), 0.0:0.1:0.4)
ℬ(x)
```

The shift is circular, so the last value, 5, appears at time zero.
The lead operator `ℒ` shifts in the opposite direction.

```@example ops
ℒ(x)
```

The first value, 1, now appears at the last time point.
For a longer lag or lead, pass the number of samples as the second argument, e.g., `ℬ(x, 2)`.
Use `ℬ!` or `ℒ!` to shift the values in place.

## Time shift

`𝒯(x, t)` adds `t` to every sample time and leaves the values unchanged.
If you specify only the offset, `𝒯(t)` returns a function that applies the shift to a series.

```@example ops
times(𝒯(x, 1.0)), times(𝒯(-0.1)(x))
```

The two series start at 1 and −0.1, respectively, with the original sampling period of 0.1.

## Reference

```@docs
ℬ
ℬ!
ℒ
ℒ!
𝒯
```
