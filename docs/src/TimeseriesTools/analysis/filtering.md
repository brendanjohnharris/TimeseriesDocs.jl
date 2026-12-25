```@meta
CurrentModule = TimeseriesTools
```

# Filtering and analytic signals

A filter keeps one range of frequencies of a series and removes the rest. The analytic signal then describes
an oscillation at every time point, by its amplitude, its phase, and its frequency.

All of these functions need [`DSP`](https://github.com/JuliaDSP/DSP.jl), which you load with `using DSP`:

| Task | Function |
|:---|:---|
| Keep a band of frequencies | [`bandpass`](@ref) |
| Keep the frequencies above a limit | [`highpass`](@ref) |
| Keep the frequencies below a limit | [`lowpass`](@ref) |
| Follow the amplitude of an oscillation | [`analyticamplitude`](@ref) |
| Follow the phase of an oscillation | [`analyticphase`](@ref) |
| Follow the frequency of an oscillation | [`instantaneousfreq`](@ref) |
| Remove changes in amplitude | [`isoamplitude`](@ref) |
| Join segments at matching phases | [`phasestitch`](@ref) |

## Filters

The example series is a 10 Hz tone in noise. The amplitude of the tone rises and falls every two seconds.
`bandpass` keeps the frequencies between 8 and 12 Hz:

```@example filt
using TimeseriesTools, DSP, Random
Random.seed!(0)
t = 0:0.001:5                                # 5 s at 1 kHz
carrier = sin.(2π * 10 .* t)                 # a 10 Hz tone
envelope = 1 .+ 0.5 .* sin.(2π * 0.5 .* t)   # its amplitude
x = Timeseries(envelope .* carrier .+ 0.5 .* randn(length(t)), t)
xb = bandpass(x, [8, 12])                    # keep 8 to 12 Hz
```

`highpass(x, 8)` keeps the frequencies above 8 Hz, and `lowpass(x, 12)` those below 12 Hz.

- The sampling rate is read from the time axis of a regular series, one with equally spaced time points. Give
  the frequencies in the inverse of the time unit: in Hz for a series in seconds.
- If the time axis has units, give the band in the inverse of that unit: `bandpass(x, [8u"Hz", 12u"Hz"])` for
  a series in seconds. Another unit can give a wrong band without an error, since only the numbers are used:
  `0.008u"kHz"` is read as 0.008 Hz.
- The band can be a vector of two elements, a tuple, or an interval, such as `8 .. 12`.
- Each variable of a multivariate series is filtered separately.
- For a plain array, pass the sampling rate as the second argument: `bandpass(v, 1000, [8, 12])`.
- The filters do not shift the series in time (they are *zero-phase*), since `filtfilt` applies a Butterworth
  filter of order 4 forward and then backward. To change the filter, give the band as a vector and pass
  `designmethod`: `bandpass(x, [8, 12]; designmethod = DSP.Butterworth(2))`.
- Without a band, `bandpass(x)` returns `x` unchanged, so that a pipeline with an optional filter stays valid.
  The same is true of `highpass(x)` and `lowpass(x)`. Only these forms work without `DSP`.

## Analytic signal

The *analytic signal* of a series is a complex series: its real part is the original, and its imaginary part
is the same oscillation a quarter of a cycle later. At each time point, the absolute value is then the
amplitude of the oscillation, and the angle is its phase.

Amplitude, phase, and frequency only have a meaning if the series is *narrowband*, with a narrow range of
frequencies. Filter first, and use the filtered series:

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

The amplitude follows the slow rise and fall of the tone. The frequency stays close to 10 Hz, except near the
ends of the series, where the phase is unreliable.

- `analyticamplitude` gives the *envelope*, a curve along the peaks of the oscillation.
- `analyticphase` gives the phase in the range `(-π, π]`. For a continuous phase, use `DSP.unwrap`.
- `instantaneousfreq` gives the rate of change of the continuous phase, in cycles per unit of time.
  `instantfreq` is another name for the same function.
- `DSP.hilbert(xb)` returns the analytic signal itself, with the dimensions and units of `xb`.
- For a series with a wide range of frequencies, `generalized_phase` from the package `GeneralizedPhase` is an
  alternative to `analyticphase`. With the package loaded, the function accepts regular series and treats
  each variable separately.

[`isoamplitude`](@ref) removes the changes in amplitude and keeps only the phase. It returns the sine of the
analytic phase, which oscillates between -1 and 1, a quarter of a cycle behind the input. For the original
timing, take the cosine instead: `cos.(analyticphase(xb))`.

## Stitching segments

[`phasestitch`](@ref) joins several series end to end, so that an oscillation continues smoothly instead of
jumping at each join. Every segment after the first starts where its phase matches the end of the one before.
Here, two segments of `x` are joined, with the phases taken from the band between 8 and 12 Hz:

```@example filt
a = x[𝑡 = 0 .. 1.3]
b = x[𝑡 = 2.0 .. 3.6]
s = phasestitch([a, b], [8, 12])
duration(a) + duration(b), duration(s)
```

The result is shorter than the two segments together: given a vector of segments, as here, `phasestitch` first
drops the unreliable ends of each segment.

- `trim` is the fraction of a segment that is dropped at each of its two ends, 0.1 by default.
- `tol` is the largest difference between two phases that still match, in radians.
- The band is only used to compute the phases, from a filtered copy. The raw segments are joined. Give the band
  as a vector or a tuple, not as an interval. Without a band, the phases come from the raw segments.
- If the phase of a segment never matches, the segment is left out, with a warning. The next segment is still
  matched to the one left out, so check the join after such a gap.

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
