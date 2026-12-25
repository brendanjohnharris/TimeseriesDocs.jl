```@meta
CurrentModule = TimeseriesBase
```

# Shift operators

Three operators shift a series in time. Two of them move the values along the time axis, and the third
moves the time axis itself:

| Task | Operator | Typed as |
|:---|:---|:---|
| Move the values to a later time (lag) | [`ℬ`](@ref) | `\scrB` |
| Move the values to an earlier time (lead) | [`ℒ`](@ref) | `\scrL` |
| Move the time axis | [`𝒯`](@ref) | `\scrT` |

`TimeseriesTools` exports all three. To type an operator, enter the code in the last column and press Tab.

## Lag and lead

`ℬ` is the backshift operator of time-series analysis. Each value moves to the next sample, so
`ℬ(x)[i] == x[i-1]`, and the last value wraps around to the start:

```@example ops
using TimeseriesTools
x = Timeseries(collect(1.0:5.0), 0.0:0.1:0.4)
ℬ(x)
```

`ℒ` is the inverse of `ℬ`. Each value moves to the previous sample, and the first value wraps around to the
end:

```@example ops
ℒ(x)
```

- `ℬ!` and `ℒ!` do the same, but overwrite the series.
- All four lag and lead operators need values that can be overwritten, such as a vector. If the values are a
  range, `collect` them first, as above.

## Time shift

`𝒯(x, t)` adds `t` to the times, and leaves the values as they are. With one argument, `𝒯(t)` returns a
function that shifts a series by `t`, which is convenient for mapping over several lags:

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
