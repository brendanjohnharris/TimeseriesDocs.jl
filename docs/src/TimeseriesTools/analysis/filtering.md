```@meta
CurrentModule = TimeseriesTools
```

# Filtering and analytic signals

## Filters

Load [`DSP`](https://github.com/JuliaDSP/DSP.jl) to filter a regularly sampled series.
Here we isolate a 10 Hz tone whose amplitude varies with a period of 2 s.

```@example filt
using TimeseriesTools, DSP, Random
Random.seed!(0)
t = 0:0.001:5                                # 5 s at 1 kHz
carrier = sin.(2π * 10 .* t)                 # a 10 Hz tone
envelope = 1 .+ 0.5 .* sin.(2π * 0.5 .* t)   # its amplitude
x = Timeseries(envelope .* carrier .+ 0.5 .* randn(length(t)), t)
xb = bandpass(x, [8, 12])                    # keep 8 to 12 Hz
```

[`bandpass`](@ref) reads the sampling rate from the time axis and filters each variable
separately. For a plain array supply the rate, as in `bandpass(v, 1000, [8, 12])`.
The band can also be a tuple or an interval (`8 .. 12`). For a single cutoff use
[`highpass`](@ref) or [`lowpass`](@ref), e.g., `highpass(x, 8)`.

Give frequencies in cycles per unit time (Hz for seconds). If the time axis has units,
supply frequencies with units too, as in `bandpass(x, [8u"Hz", 12u"Hz"])` for times in seconds.

`DSP.filtfilt` applies the filter forward and backward, giving zero phase shift.
The default filter design is `designmethod = DSP.Butterworth(4)`.
Without a cutoff or band, all three functions return the input series unchanged, even
without `DSP`.

## Analytic signal

The analytic signal has the original series as its real part and the Hilbert transform
as its imaginary part. `DSP.hilbert(xb)` returns this complex series with the dimensions
and units of `xb`.

For a narrowband signal such as `xb`, the magnitude gives the amplitude envelope and the
angle gives the phase. [`instantaneousfreq`](@ref) differentiates the unwrapped phase
to estimate frequency in cycles per unit time.

```@example filt
A = analyticamplitude(xb)
ϕ = analyticphase(xb)        # in radians, not shown below
f = instantaneousfreq(xb)    # in Hz

using CairoMakie, TimeseriesMakie
fig = Figure(size = (700, 500))
ax1 = Axis(fig[1, 1]; ylabel = "Value")
lines!(ax1, x; color = (:gray, 0.5), label = "raw")
lines!(ax1, xb; label = "8 to 12 Hz")
lines!(ax1, A; color = :black, linewidth = 2, label = "amplitude")
Legend(fig[0, 1], ax1; orientation = :horizontal)
ax2 = Axis(fig[2, 1]; xlabel = "Time (s)", ylabel = "Frequency (Hz)",
           limits = (nothing, (5, 15)))
lines!(ax2, f)
linkxaxes!(ax1, ax2)
fig
```

The envelope follows the slow modulation while the frequency stays near 10 Hz except
at the ends of the recording, where the phase estimate is unreliable.

[`analyticphase`](@ref) wraps the phase to `(-π, π]`. Use `DSP.unwrap` for a continuous phase
or [`isoamplitude`](@ref) for the cosine of the phase. Near zero amplitude the phase is
unreliable, and at zero amplitude `isoamplitude` returns zero. For broadband signals, `GeneralizedPhase.generalized_phase` accepts
a regular series and estimates phase separately for each variable.

## Stitching segments

[`phasestitch`](@ref) joins segments at matching phases. The band (a vector or tuple)
selects the oscillation used to estimate phase, while the joined samples come from the
original series. Omit the band to estimate phase directly from the samples.

```@example filt
a = x[𝑡 = 0 .. 1.3]
b = x[𝑡 = 2.0 .. 3.6]
s = phasestitch([a, b], [8, 12])
duration(a) + duration(b), duration(s)
```

For a vector of segments, `phasestitch` discards a fraction `trim` (default 0.1) at
both ends of each segment. Each subsequent segment starts at the first sample whose
phase differs from the last retained phase by less than `tol` (default 0.05 radians).
If no sample matches, `phasestitch` warns and skips the segment.

## Reference

```@docs
bandpass
highpass
lowpass
analyticphase
analyticamplitude
instantaneousfreq
isoamplitude
phasestitch
```
