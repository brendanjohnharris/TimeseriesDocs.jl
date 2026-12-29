```@meta
CurrentModule = MoreMaps
```

# Extending MoreMaps

A [backend](backends.md) schedules the calls to the mapped function.
A [progress logger](progress.md) records each completed call.

## A new backend

Define a subtype of `MoreMaps.Backend` and specialize `MoreMaps._map` on the corresponding
`Chart`. Here `Halves` assigns the odd and even indices to separate tasks.

```@example interface
using MoreMaps

struct Halves <: MoreMaps.Backend end
const HalvesChart = Chart{L, B} where {L, B <: Halves}

function MoreMaps._map(f, C::HalvesChart, itrs...)
    return MoreMaps._run_map(f, C, itrs) do g, ys, idxs, xs
        compute(range) = for i in range
            x = map(Base.Fix2(getindex, i), xs)    # v[i] for v in xs
            @inbounds ys[i][] = g(i, x...)
        end
        @sync for start in 1:2
            Threads.@spawn compute(start:2:length(idxs))
        end
    end
end

map(x -> x^2, Chart(Halves()), 1:6)
```

`HalvesChart` matches any [leaf type](leaf.md) `L` with backend type `B <: Halves`.
`MoreMaps._run_map` allocates the output, opens the logger, and calls the `do` block
(the kernel) with the following arguments.

| Argument | Meaning |
|:---|:---|
| `g` | Calls `f` and reports progress |
| `ys` | Zero-dimensional views into the output |
| `idxs` | Index paths to the leaves of the first input |
| `xs` | Views of the leaves of each input |

Call `g(i, x...)` once for each `i` in `eachindex(idxs)` and store the result in `ys[i][]`.
Use `@sync` to wait for all the tasks, since `_run_map` closes the logger as soon as
the kernel returns or throws.

## A new progress logger

Use an atomic counter since several threads can finish calls simultaneously.

```@example interface
struct Counter <: MoreMaps.Progress
    n::Threads.Atomic{Int}
end
Counter() = Counter(Threads.Atomic{Int}(0))

MoreMaps.init_log!(P::Counter, total::Int) = (P.n[] = 0)
MoreMaps.log_log!(P::Counter, i::Int) = Threads.atomic_add!(P.n, 1)
MoreMaps.close_log!(P::Counter) = nothing

P = Counter()
map(sqrt, Chart(Threaded(), P), 1:25)
P.n[]
```

| Method | Called |
|:---|:---|
| `init_log!(P, total)` | once, before the first element |
| `log_log!(P, i)` | for each element, possibly from several threads at once |
| `close_log!(P)` | once, at the end, also if your mapped function throws an error |

To process individual results without writing a logger, use
[`CallbackLogger`](progress.md#CallbackLogger), which also works across processes.

### Optional methods

Define `MoreMaps.log_log!(P, i, y)` to receive the result `y`, or
`MoreMaps.init_log!(P, total, C)` to receive the chart `C`.
Both methods default to the corresponding two-argument call.

### Events from several processes

To collect events from workers in the process that calls `map`, subtype
`MoreMaps.ChannelProgress`. Name the `RemoteChannel` field `channel` and the task that
processes the events `consumer`.

```julia
using Distributed: RemoteChannel

mutable struct MyLogger <: MoreMaps.ChannelProgress
    channel::Union{Nothing, RemoteChannel{Channel{Bool}}}
    consumer::Union{Nothing, Task}
    # your own fields
end
```

Include `Nothing` in the field types if the channel and task are created after the
logger. Assert the concrete type on access, e.g., `P.consumer::Task`. When sending
the logger to a worker, `Serialization.serialize` replaces the consumer with `nothing`.

1. Open a channel for events of type `T` with `MoreMaps._open_channel!(P, T)`.
2. Send each event with `MoreMaps._report!(P, event)`, which lets the consumer run
   if both tasks share a thread.
3. Call `MoreMaps._close_consumer!(P, sentinel)` to send the last event and wait for the consumer.

For complete examples, see
[`LogLogger.jl`](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/src/LogLogger.jl) and
[`CallbackLogger.jl`](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/src/CallbackLogger.jl).

## Helper functions

- `MoreMaps._progress_every(total, nlogs)` gives the number of elements between two reports.
- `MoreMaps._format_human_time(seconds)` returns a duration as a short string, such as `"10s"`.

```@docs
MoreMaps._run_map
```
