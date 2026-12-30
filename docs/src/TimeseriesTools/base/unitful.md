```@meta
CurrentModule = TimeseriesBase
```

# Units

[Unitful.jl](https://github.com/PainterQubits/Unitful.jl) lets you specify units independently for the values and the sample times.

## A series with units

Here we measure voltage in volts (`u"V"`) at intervals of 0.01 s (`u"s"`).

```@example unit
using TimeseriesTools, Unitful
t = (0.0:0.01:1.0) * u"s"
x = Timeseries(sin.(ustrip.(t)), t) * u"V"    # ustrip drops the unit
timeunit(x), unit(x), dimunit(x, 𝑡), samplingrate(x)
```

[`timeunit(x)`](@ref timeunit) and `dimunit(x, 𝑡)` both give seconds, so the sampling rate is in inverse seconds.
Use [`dimunit`](@ref) for any dimension with numeric labels.
`unit(x)` gives the unit of the measurements, here volts, or `NoUnits` for plain numbers.

Specify sampling periods and frequencies in compatible units.
For example, the frequency spacing of a power spectrum can be given in kilohertz even when the time axis is in seconds.

```@example unit
S = powerspectrum(x, 0.005u"kHz")
unit(S), unit(centralderiv(x))
```

The power spectral density has units of `s V²`, equivalent to `V²/Hz`.
The derivative measures the rate of change in volts per second.

!!! note
    Include the time unit when filtering a voltage recording.
    With units on the values alone, the power spectrum of the filtered series can throw a `DimensionError`.

## Selection by time

The two ends of a time interval can have different units.

```@example unit
times(x[𝑡 = 250u"ms" .. 0.5u"s"])
```

The result runs from 0.25 to 0.5 s, in the units of the time axis.
Plain numbers for the limits give a `DimensionError`.

## Removing and restoring units

For functions that expect plain numbers, [`ustripall`](@ref) removes the units from the values and all dimension labels.

```@example unit
y = ustripall(x)
timeunit(y) == unit(y) == NoUnits
```

The numerical values stay the same, so the time `0.25u"s"` in `x` becomes `0.25` in `y`.
Multiplying `y` by `u"V"` restores the units of the measurements.
To restore seconds on the time axis, use [`relabel`](arrays.md#New-labels).

```@example unit
z = relabel(y * u"V", 𝑡 => times(y) * u"s")
z == x
```

## Type name

[`UnitfulTimeseries`](@ref) identifies a series by the units on the time axis.
The values can have units of their own or be plain numbers.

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
