```@meta
CurrentModule = TimeseriesBase
```

# Shift operators

You can shift the values in a time series by a number of samples or shift the times by a fixed interval.

## Lag and lead

The backshift operator [`ℬ`](@ref) moves each value one position forward by default.
Watch what happens to the last value.

```@example ops
using TimeseriesTools
x = Timeseries(collect(1.0:5.0), 0.0:0.1:0.4)
ℬ(x)
```

It appears at the beginning, since the shift is circular.
The lead operator [`ℒ`](@ref) shifts in the opposite direction.

```@example ops
ℒ(x)
```

You can pass the number of samples as a second argument, e.g. `ℬ(x, 2)`.
`ℬ!` and `ℒ!` overwrite the original series.
Even the versions that make a copy need writable data, so we used `collect` on the range of values above.

## Time shift

[`𝒯`](@ref) adds an offset to the times and keeps the values in place.
With just the offset, `𝒯` returns a function that you can apply to a series.

```@example ops
times(𝒯(x, 1.0)), times(𝒯(-0.1)(x))
```

In the Julia REPL, type `\scrB`, `\scrL`, or `\scrT` and press Tab to enter `ℬ`, `ℒ`, or `𝒯`, respectively.

## Reference

```@docs
ℬ
ℬ!
ℒ
ℒ!
𝒯
```
