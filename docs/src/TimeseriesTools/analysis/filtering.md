```@meta
CurrentModule = TimeseriesTools
```

# Filtering and analytic signals

To follow the amplitude of a tone in a noisy recording, we'll first isolate the tone with a band-pass filter and then compute its [envelope](#Analytic-signal).

## Filters

We'll use a 10 Hz tone whose amplitude rises and falls once every two seconds.
Let's add some noise to the recording.

```@example filt
using TimeseriesTools, DSP, Random
Random.seed!(0)
t = 0:0.001:5                                # 5 s at 1 kHz
carrier = sin.(2π * 10 .* t)                 # a 10 Hz tone
envelope = 1 .+ 0.5 .* sin.(2π * 0.5 .* t)   # its amplitude
x = Timeseries(envelope .* carrier .+ 0.5 .* randn(length(t)), t)
nothing # hide
```

The times are in seconds, so the cutoff frequencies are in hertz.
With [DSP](https://github.com/JuliaDSP/DSP.jl) loaded, we can use [`bandpass`](@ref) to attenuate frequencies outside the range from 8 to 12 Hz.

```@example filt
xb = bandpass(x, [8, 12])
```

`bandpass` gets the sampling rate from the [regular time axis](../base/timeseries.md#Regular-sampling) of `x`.
For a plain array you supply it yourself, as in `bandpass(parent(x), 1000, [8, 12])`.
Each column is filtered separately. If the times have units, give the cutoffs units as well, e.g. `[8u"Hz", 12u"Hz"]`.

For a single cutoff you can use [`highpass`](@ref) or [`lowpass`](@ref).
All three filters apply a fourth-order Butterworth filter forward and backward by default to avoid a phase shift.
You can change the design with `designmethod`. Without a cutoff, e.g. `lowpass(x)`, you get `x` back even if you haven't loaded `DSP`.

## Analytic signal

Now that we've narrowed the range of frequencies, let's estimate the amplitude of the tone.
`DSP.hilbert(xb)` gives us a complex time series called the *analytic signal*.
Its real part is `xb`. Its magnitude gives us the amplitude and its angle gives us the phase.

```@example filt
A = analyticamplitude(xb)
ϕ = analyticphase(xb)        # in radians, not shown below
f = instantaneousfreq(xb)    # in Hz
```

How well did we recover the original oscillation? Let's plot the amplitude over the recording and the instantaneous frequency underneath.

```@example filt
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

The black curve follows the peaks of the filtered signal. This is often called the *envelope*.
The frequency stays close to 10 Hz over most of the recording. Be careful near the ends, where the phase estimate is less reliable.

You can also remove the amplitude variation with [`isoamplitude`](@ref).
It gives you the cosine of the phase, with a value of zero wherever the analytic amplitude vanishes.

!!! info
    For a broadband signal you can also use `GeneralizedPhase.generalized_phase`.
    Load `GeneralizedPhase` to apply it to each variable of a regularly sampled series.

## Stitching segments

Suppose we only have two short sections of the recording. If we put them end to end, the tone might jump from a peak to a trough at the join.
[`phasestitch`](@ref) lets us choose the join based on the phase in the 8 to 12 Hz band.

```@example filt
a = x[𝑡 = 0 .. 1.3]
b = x[𝑡 = 2.0 .. 3.6]
s = phasestitch([a, b], [8, 12])
duration(a) + duration(b), duration(s)
```

Why is the result shorter? With a vector of segments, `phasestitch` trims 10% off each end by default.
It then looks for a phase in the next segment within `tol` radians of the last retained phase and starts there.
If there's no match, it warns you and skips that segment.

Pass the band as a vector or tuple. Only the phase calculation uses the filtered data.
The samples in `s` come from the original recording. If you omit the band, the phases do too.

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
