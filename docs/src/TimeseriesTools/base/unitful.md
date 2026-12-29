```@meta
CurrentModule = TimeseriesBase
```

# Units

The times and values in a series can have different units.
Let's take a recording in volts and label the time axis in seconds.

## A series with units

With [Unitful](https://github.com/PainterQubits/Unitful.jl) you can multiply the time axis by `u"s"` and the measurements by `u"V"`.

```@example unit
using TimeseriesTools, Unitful
t = (0.0:0.01:1.0) * u"s"
x = Timeseries(sin.(ustrip.(t)), t) * u"V"    # ustrip drops the unit
timeunit(x), unit(x), dimunit(x, 𝑡), samplingrate(x)
```

`timeunit(x)` is short for `dimunit(x, 𝑡)`.
`unit(x)` gives you the unit of the measurements or `NoUnits` for plain numbers.
If the times have units, `x` is a [`UnitfulTimeseries`](@ref) even when the values are plain numbers.

Give time intervals and frequencies compatible units too.
For example, we can specify the frequency spacing in kilohertz even though the times are in seconds.

```@example unit
S = powerspectrum(x, 0.005u"kHz")
unit(S), unit(centralderiv(x))
```

Here the power spectrum has units of `V²/Hz` and the derivative has units of `V/s`.

!!! note
    If your voltages have units and your times are plain numbers, the power spectrum of a filtered series can throw a `DimensionError`.
    Include the time unit as well.

## Selection by time

You can even use different units for the two ends of an interval.

```@example unit
times(x[𝑡 = 250u"ms" .. 0.5u"s"])
```

Using plain numbers for these limits throws a `DimensionError`.

## Removing and restoring units

If a function expects plain numbers, [`ustripall`](@ref) removes the units from the data and the dimension labels.

```@example unit
y = ustripall(x)
timeunit(y) == unit(y) == NoUnits
```

`ustripall` keeps the numerical values in their original units. For example, `250u"ms"` becomes `250`.
Multiplying `y` by `u"V"` restores the voltage unit. To put seconds back on the time axis, use [`relabel`](@ref).

```@example unit
z = relabel(y * u"V", 𝑡 => times(y) * u"s")
z == x
```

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
