```@meta
CurrentModule = TimeseriesBase
```

# Units

The values and the times of a series can have units from
[`Unitful`](https://github.com/PainterQubits/Unitful.jl), such as volts and seconds. Most operations carry
the units along, and you can remove them for code that needs plain numbers.

## A series with units

Multiply the times and the values by their units, written as `u"s"` or `u"V"`:

```@example unit
using TimeseriesTools, Unitful
t = (0.0:0.01:1.0) * u"s"
x = Timeseries(sin.(ustrip.(t)), t) * u"V"    # ustrip drops the unit
timeunit(x), unit(x), dimunit(x, 𝑡), samplingrate(x)
```

- [`timeunit`](@ref) returns the unit of the time axis.
- [`unit`](@ref) returns the unit of the values, or `NoUnits` if the values have none.
- [`dimunit`](@ref) returns the unit of any dimension with numeric labels, here of `𝑡`.
- Give sampling periods and frequencies a unit too. Any unit of the same kind works, as in
  `powerspectrum(x, 0.005u"kHz")`.
- Give units to both the times and the values. With units on the values only, the spectrum of a filtered series
  throws a `DimensionError`.

Results have units too. For this series, in volts and seconds, the sampling rate is in `s^-1`, the power
spectrum in `V^2/Hz`, and a derivative in `V/s`.

## Selection by time

When you select a part of the series, give the times with a unit. Any unit of time works, here on a time
axis in seconds:

```@example unit
times(x[𝑡 = 250u"ms" .. 0.5u"s"])
```

Plain numbers throw a `DimensionError`.

## Removing and restoring units

[`ustripall`](@ref) removes the units from the values and from every axis. Use it before you pass a series
to code that does not accept units:

```@example unit
y = ustripall(x)
timeunit(y) == unit(y) == NoUnits
```

The result is an ordinary `ToolsArray`. The numbers stay the same, so a time of 250 ms becomes 250, not 0.25. In
an array of arrays, the inner arrays lose their units too.

Multiplying by a unit restores the units of the values only. To give the time axis its unit back, use
[`relabel`](@ref) (new in version 0.3.1 of `TimeseriesBase`):

```@example unit
z = relabel(y * u"V", 𝑡 => times(y) * u"s")
z == x
```

## Type name

To write a method for series with units, use [`UnitfulTimeseries`](@ref): any series whose *time axis* has
units. The values can have units of their own or not.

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
