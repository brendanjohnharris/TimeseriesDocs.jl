```@meta
CurrentModule = TimeseriesBase
```

# Shift operators

| Task | Operator | Typed as |
|:---|:---|:---|
| Move the values to a later time (lag) | [`ℬ`](@ref) | `\scrB` |
| Move the values to an earlier time (lead) | [`ℒ`](@ref) | `\scrL` |
| Move the time axis | [`𝒯`](@ref) | `\scrT` |

Type the code in the last column followed by Tab.

## Lag and lead

The backshift `ℬ` moves each value one sample forward, wrapping the last value to the
start. Both `ℬ` and the inverse shift `ℒ` need mutable storage, so `collect` a range first.

```@example ops
using TimeseriesTools
x = Timeseries(collect(1.0:5.0), 0.0:0.1:0.4)
ℬ(x)
```

`ℒ` moves the first value to the end.

```@example ops
ℒ(x)
```

Use `ℬ!` and `ℒ!` to shift the values in place.

## Time shift

`𝒯(x, t)` adds `t` to each time point without moving the values. The one-argument
form `𝒯(t)` returns a function that applies the same shift to a series.

```@example ops
times(𝒯(x, 1.0)), times(𝒯(-0.1)(x))
```

## Reference

```@docs
ℬ
ℬ!
ℒ
ℒ!
𝒯
```
