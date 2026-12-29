```@meta
CurrentModule = TimeseriesTools
```

# Spectra and spectrograms

A power spectrum shows how the power in a recording is distributed over frequencies.
If you also want to know *when* a particular frequency occurs, you can use a [spectrogram](#Wavelet-spectrograms).

## Power spectra

Let's add some noise to a 5 Hz tone and see if we can recover its frequency with [`powerspectrum`](@ref).
We'll sample the signal at regular intervals of 1 ms.

```@example spec
using TimeseriesTools, Random
Random.seed!(0)
t = 0.0:0.001:9.999   # 10 s at 1 kHz
x = Timeseries(sin.(2π * 5 .* t) .+ 0.2randn(length(t)), t)
S = powerspectrum(x, 0.1)
```

Have a look at the [frequency axis](../base/spectra.md) of `S`. It runs from 0 to 500 Hz, half the sampling rate.
We can use [`freqs`](@ref) to look up the frequency with the most power.

```@example spec
freqs(S)[argmax(parent(S))]
```

### Frequency resolution

The second argument of `powerspectrum`, `f_min`, sets the frequency spacing.

```@example spec
freqs(S)[2] - freqs(S)[1]
```

For a spacing of 0.1 Hz we need the full ten seconds of data.
Let's try a spacing of 1 Hz instead. Now we can divide the recording into segments of one second each.
With an underscore in front of `powerspectrum` we get to see the spectrum of each segment.

```@example spec
W = _powerspectrum(x, 1.0)
size(W)
```

Why are there 19 segments? The first starts at 0 s, the next at 0.5 s, and so on.
Each segment overlaps half the previous one. Here `powerspectrum` applies a Hann window to each segment before taking the Fourier transform.
`powerspectrum(x, 1.0)` uses Welch's method, averaging the spectra of the overlapping segments along the second dimension, `window`.

The segment length is `samplingrate(x) / f_min` rounded up to an even number of samples.
This can give you a slightly finer spacing than the `f_min` you requested.
You'll get an error if the segment doesn't fit in the recording.
By default the calculation uses a quarter of the samples, up to 1000, before rounding.
Pass `0` to use the whole recording, dropping the last sample if the length is odd.

### Units and scale

If your times have units, you can pass e.g. `0.1u"Hz"` for `f_min` whether the times are in seconds or milliseconds.
A plain number counts in inverse time units, so `0.1` with times in milliseconds means 100 Hz.

For a voltage in volts sampled at times in seconds, `powerspectrum` gives you power per unit frequency in V²/Hz.
It's the [energy spectrum](@ref energyspectrum) divided by the duration of the recording.

!!! info
    Only the nonnegative frequencies are returned. Their contributions aren't doubled.
    If you sum the spectrum, giving the value at zero half weight, and multiply by the frequency spacing, you'll get about half the mean square of the signal.

### Multivariate series

With several variables you get one spectrum per variable. The variable labels stay the same.

```@example spec
m = Timeseries(randn(10000, 3), t, Var([:a, :b, :c]))
Sm = powerspectrum(m, 0.5)
dims(Sm)
```

## Log-frequency sampling

To see what happens when we plot a spectrum on a logarithmic axis, let's generate some pink noise with [`colorednoise`](@ref).
Its power falls off like `1/f`, so we expect a slope of -1 on the logarithmic axes of [`plotspectrum`](../../TimeseriesMakie/recipes.md#Spectrum).

```@example spec
using CairoMakie, TimeseriesMakie
pink = colorednoise(0.0:0.001:100.0; α = 1.0)   # power ∝ 1/f
P = powerspectrum(pink, 0.1)
plotspectrum(P)
```

Notice how closely spaced the points are at high frequencies.
[`logsample`](@ref) groups them into bins of equal width on the logarithmic axis and takes the geometric mean in each bin.

```@example spec
L = logsample(P[𝑓 = 1 .. 500])
length(P), length(L)
```

Let's plot the averages on top of the original spectrum.

```@example spec
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, collect(freqs(P))[2:end], collect(parent(P))[2:end];
       color = (:gray, 0.5), label = "linear")
scatter!(ax, collect(lookup(L, 𝑓)), collect(parent(L));
         label = "logsample")
axislegend(ax)
fig
```

The first two frequencies you give `logsample` determine the bin width.
Try starting at 0.1 Hz instead of 1 Hz. The first two frequencies will be a factor of two apart, so you'll get just one bin per octave.

For [fitting a spectrum](peaks.md) you'll usually want finer bins, as in the plot.
To work with the individual samples in each bin, use [`logbin`](@ref).
Both functions expect a single spectrum with positive, ascending frequencies and no units.
For several variables you can remove the units and use `map`.

```@example spec
plain = ustripall(Sm)[𝑓 = 5 .. 400]
stack(map(logsample, eachslice(plain; dims = Var))) |> dims
```

## Wavelet spectrograms

Suppose a second tone starts halfway through the recording.
With `ContinuousWavelets` loaded, [`waveletspectrogram`](@ref) gives us the continuous wavelet transform at each time and frequency.
We'll keep frequencies up to 40 Hz with `pass`.

```@example wavelet
using TimeseriesTools, ContinuousWavelets, CairoMakie
t = 0:0.002:4
slow = sin.(2π * 5 .* t)
fast = (t .> 2) .* sin.(2π * 20 .* t)                   # joins at 2 s
tones = Timeseries(slow .+ fast, t)
W = waveletspectrogram(tones; pass = 40)[𝑓 = 1 .. 40]   # up to 40 Hz
dims(W)
```

The column labeled 0 Hz contains a local average, so we've left it out.
The remaining values are complex. Let's plot their magnitudes with `heatmap!`.

```@example wavelet
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Frequency (Hz)")
heatmap!(ax, times(W), freqs(W), parent(abs.(W)))
fig
```

You can follow the 5 Hz tone across the whole plot. The band at 20 Hz appears about two seconds in.

Use a regularly sampled series and strip any units with `ustripall` first.
Compare magnitudes within a single transform, as the scale depends on the recording length and the number of wavelets per octave (`Q`).
For data on the GPU, omit `pass` and select the frequencies afterwards.

## Reference

```@docs
powerspectrum
energyspectrum
_powerspectrum
_energyspectrum
colorednoise
logsample
logbin
waveletspectrogram
```
