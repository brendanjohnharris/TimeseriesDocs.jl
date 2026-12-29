```@meta
CurrentModule = TimeseriesTools
```

# Filtering and analytic signals

## Filters

The amplitude of this 10 Hz tone varies with a period of 2 s.
To estimate the amplitude in the presence of noise, first isolate the tone with a band-pass filter.

```@example filt
using TimeseriesTools, DSP, Random
Random.seed!(0)
t = 0:0.001:5                                # 5 s at 1 kHz
carrier = sin.(2π * 10 .* t)                 # a 10 Hz tone
envelope = 1 .+ 0.5 .* sin.(2π * 0.5 .* t)   # its amplitude
x = Timeseries(envelope .* carrier .+ 0.5 .* randn(length(t)), t)
nothing # hide
```

With [DSP](https://github.com/JuliaDSP/DSP.jl) loaded, [`bandpass`](@ref) attenuates frequencies outside a specified band.
The times in `x` are in seconds, so the limits of the band are in hertz.

```@example filt
xb = bandpass(x, [8, 12])
```

`bandpass` reads the sampling rate from the [regular time axis](../base/timeseries.md#Regular-sampling) of `x` and filters each variable separately.
For a plain array, supply the sampling rate as in `bandpass(parent(x), 1000, [8, 12])`.

You can also specify the band as a tuple or an interval (`8 .. 12`).
For times with units, give the frequencies units too, e.g., `[8u"Hz", 12u"Hz"]`.
The filter converts the frequencies to the units of the sampling rate.

For a single cutoff, [`highpass`](@ref) attenuates frequencies below the cutoff and [`lowpass`](@ref) those above.
All three filters use `DSP.filtfilt` to filter forward and backward, giving zero phase shift.
The default design is `DSP.Butterworth(4)`. To change the order, use e.g., `bandpass(x, [8, 12]; designmethod = DSP.Butterworth(2))`.

Without a cutoff or band, all three functions return the input series unchanged, even without `DSP`.

## Analytic signal

`DSP.hilbert(xb)` returns the *analytic signal*, a complex series with the dimensions and units of `xb`.
The real part is `xb` and the imaginary part is its Hilbert transform.

For a narrow band of frequencies, the magnitude of the analytic signal gives the amplitude of the oscillation and the angle gives the phase.
[`instantaneousfreq`](@ref) (also called `instantfreq`) estimates the frequency from the rate of change of the phase, in cycles per unit time.

```@example filt
A = analyticamplitude(xb)
ϕ = analyticphase(xb)        # in radians, not shown below
f = instantaneousfreq(xb)    # in Hz
```

The first frequency estimate exceeds 13 Hz. To compare the estimates over the full 5 s, plot the amplitude over the filtered signal and the frequency below.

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

The black curve follows the peaks of the filtered signal (blue).
This curve, the *amplitude envelope*, reaches a maximum about once every 2 s.
The frequency stays close to 10 Hz except near the ends of the series, where the phase estimate is unreliable.

[`analyticphase`](@ref) wraps the phase to the interval from −π to π.
Use `DSP.unwrap` for a continuous phase.
To remove the amplitude variation, [`isoamplitude`](@ref) returns the cosine of the phase.
The phase is unreliable where the amplitude is small, and `isoamplitude` returns zero at zero amplitude.
For the sine, use `sin.(analyticphase(xb))`.

For a broadband signal, load `GeneralizedPhase`.
`GeneralizedPhase.generalized_phase` estimates phase separately for each variable of a regularly sampled series.

## Stitching segments

[`phasestitch`](@ref) joins segments of a recording at matching phases of an oscillation.
Here we use the phase in the band from 8 to 12 Hz to join two segments of `x`.
The samples in the result come from the original recording.

```@example filt
a = x[𝑡 = 0 .. 1.3]
b = x[𝑡 = 2.0 .. 3.6]
s = phasestitch([a, b], [8, 12])
duration(a) + duration(b), duration(s)
```

The joined series spans 2.31 s, compared with 2.9 s for the two segments together.
Given a vector of segments, `phasestitch` discards a fraction `trim` (default 0.1) at both ends of each segment.
Each subsequent segment starts at the first sample whose phase differs from the last retained phase by less than `tol` (default 0.05 radians).
If no sample matches, `phasestitch` warns and skips that segment.

Pass the band as a vector or tuple. Omit the band to estimate the phase directly from the unfiltered samples.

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
