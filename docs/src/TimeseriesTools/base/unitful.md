```@meta
CurrentModule = TimeseriesBase
```

# Units

## A series with units

[Unitful.jl](https://github.com/PainterQubits/Unitful.jl) lets you specify units for the values
and the time points independently. Here we sample a voltage every 0.01 s.

```@example unit
using TimeseriesTools, Unitful
t = (0.0:0.01:1.0) * u"s"
x = Timeseries(sin.(ustrip.(t)), t) * u"V"    # ustrip drops the unit
timeunit(x), unit(x), dimunit(x, 𝑡), samplingrate(x)
```

The units of voltage and time give a sampling rate in
``\mathrm{s^{-1}}``, a derivative in ``\mathrm{V/s}``, and a power spectral density in ``\mathrm{V^2/Hz}``.
If only the values have units, computing the spectrum of a filtered series can throw a `DimensionError`.

## Selection by time

Select times with any compatible unit, since plain numbers give a `DimensionError`.

```@example unit
times(x[𝑡 = 250u"ms" .. 0.5u"s"])
```

Sampling periods and frequencies can also use compatible units, as in `powerspectrum(x, 0.005u"kHz")`.

## Removing and restoring units

[`ustripall`](@ref) removes units from the values and all dimension labels without converting
the numbers. For example, 250 ms becomes `250`.

```@example unit
y = ustripall(x)
timeunit(y) == unit(y) == NoUnits
```

Multiplying `y` by `u"V"` restores the units of the values. Restore seconds on the time axis
with [`relabel`](arrays.md#New-labels).

```@example unit
z = relabel(y * u"V", 𝑡 => times(y) * u"s")
z == x
```

## Type name

[`UnitfulTimeseries`](@ref) identifies a series by the units on the time axis, regardless
of the units of the values.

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
