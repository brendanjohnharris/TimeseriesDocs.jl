```@meta
CurrentModule = TimeseriesBase
```

# Unitful integration

Time lookups and values can carry [`Unitful`](https://github.com/PainterQubits/Unitful.jl)
units. Units propagate through most operations: for a series in volts with times in seconds, the
sampling rate is in `s^-1`, the power spectrum in `V^2/Hz`, and a derivative in `V/s`. The functions
below return or strip these units.

```@example unit
using TimeseriesTools, Unitful
t = (0.0:0.01:1.0) * u"s"
x = Timeseries(sin.(ustrip.(t)), t) * u"V"
timeunit(x), unit(x), dimunit(x, 𝑡), samplingrate(x)
```

A series whose *time* lookup is unitful is a [`UnitfulTimeseries`](@ref); the values may or
may not carry units of their own. [`unit`](@ref) returns the unit of the values (`NoUnits`
when there is none), [`timeunit`](@ref) that of the time axis, and [`dimunit`](@ref) that of
any dimension with numeric labels.

[`ustripall`](@ref) recursively strips units from values *and* lookups, returning a plain
`ToolsArray`. Use it when handing data to code that does not accept units.

```@example unit
y = ustripall(x)
timeunit(y) == unit(y) == NoUnits
```

Multiplying by a unit restores the units of the values only. Give the time axis its unit back with
[`relabel`](@ref):

```@example unit
z = relabel(y * u"V", 𝑡 => times(y) * u"s")
z == x
```

Selectors take quantities in any compatible unit, so `x[𝑡 = 250u"ms" .. 0.5u"s"]` works on a time
axis in seconds. Plain numbers throw a `DimensionError`.

## Reference

```@docs
UnitfulTimeseries
UnitfulSpectrum
UnitfulIndex
TimeseriesBase.UnitfulTools.UnitfulTimeIndex
unit(::Union{<:AbstractTimeseries, AbstractSpectrum})
dimunit
timeunit
frequnit
ustripall
```
