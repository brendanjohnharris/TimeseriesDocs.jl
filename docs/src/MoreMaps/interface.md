```@meta
CurrentModule = MoreMaps
```

# Extending MoreMaps

If none of the [backends](backends.md) or [progress loggers](progress.md) suits you, write your own. You
define a type and a few methods, and `MoreMaps` does the rest, such as creating the output and closing the
logger.

## A new backend

A backend is a subtype of `MoreMaps.Backend`. The following backend divides the elements between two
tasks:

```@example interface
using MoreMaps

struct Halves <: MoreMaps.Backend end                     # 1.
const HalvesChart = Chart{L, B} where {L, B <: Halves}    # 2.

function MoreMaps._map(f, C::HalvesChart, itrs...)        # 3.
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

1. `Halves` is the type of the backend. You pass a value of this type, `Halves()`, to a `Chart`.
2. `HalvesChart` stands for every `Chart` with this backend. `B` is the type of the backend. `L` is the
   [leaf type](leaf.md), which a `Chart` stores as a type parameter rather than as a field.
3. `MoreMaps._map` runs a map with such a chart. Let `MoreMaps._run_map` do most of the work: it creates
   the output, opens the logger, calls the `do` block, and closes the logger, also if the block throws an
   error.

The `do` block is called the kernel, and decides which task computes which element. The kernel receives:

| Argument | Meaning |
|:---|:---|
| `g` | the function to call for each element, as `g(i, x...)` |
| `ys` | the places for the results, as zero-dimensional views into the output |
| `idxs` | the indices of the elements: `length(idxs)` is the total number |
| `xs` | the elements (leaves) of each input, also as views |

- Call `g` once for each `i` in `eachindex(idxs)`, and store the result with `ys[i][] = value`.
- Always call `g`, not `f`: `g` calls `f` and also reports the progress.
- Let the kernel wait for every task that it starts. `@sync` waits, even if one of the tasks throws an
  error.

## A new progress logger

A progress logger is a subtype of `MoreMaps.Progress` with three methods. The following logger counts the
elements:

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

The counter is atomic, that is, safe to change from several threads at once, since a threaded backend
calls `log_log!` in this way.

If you only want to receive each result as it completes, use [`CallbackLogger`](progress.md#CallbackLogger),
which is also safe with distributed backends. Write your own logger to control the reporting itself.

### Optional methods

Two more methods give your logger more information. If you do not define them, `MoreMaps` calls the
methods with two arguments instead.

- `MoreMaps.log_log!(P, i, y)` also receives the result `y`, for example to compute a score, as
  `QualityLogger` does.
- `MoreMaps.init_log!(P, total, C)` also receives the `Chart`, for example to print its settings.

### Events from several processes

A logger can collect its events in one place, as `LogLogger` and `CallbackLogger` do. The events are sent
through a `RemoteChannel`, a queue that works between processes, to one `Task`, the consumer. The consumer
runs in the driver process, that is, the process in which you call `map`.

For such a logger, define a subtype of `MoreMaps.ChannelProgress` instead of `MoreMaps.Progress`, and name
the two fields `channel` and `consumer`:

```julia
using Distributed: RemoteChannel

mutable struct MyLogger <: MoreMaps.ChannelProgress
    channel::Union{Nothing, RemoteChannel{Channel{Bool}}}
    consumer::Union{Nothing, Task}
    # your own fields
end
```

Give both fields concrete types. If the logger is created before the channel and the task, add `Nothing`
with a `Union`, as here. Then assert the concrete type wherever you use a field, as in `P.consumer::Task`.

A subtype of `MoreMaps.ChannelProgress` can use:

- `MoreMaps._open_channel!(P, T)`, which opens the channel for events of type `T`
- `MoreMaps._report!(P, event)`, which sends an event and lets the consumer run if both tasks share
  a thread
- `MoreMaps._close_consumer!(P, sentinel)`, which sends the last event, `sentinel`, and waits for the
  consumer to finish
- a method of `Serialization.serialize` that replaces the consumer by `nothing`, so that the logger can be
  sent to the worker processes

For complete examples, see
[`LogLogger.jl`](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/src/LogLogger.jl) and
[`CallbackLogger.jl`](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/src/CallbackLogger.jl) in
the source of `MoreMaps`.

## Helper functions

- `MoreMaps._progress_every(total, nlogs)` gives the number of elements between two reports.
- `MoreMaps._format_human_time(seconds)` returns a duration as a short string, such as `"10s"`.
- `MoreMaps._run_map(kernel!, f, C, itrs)` runs a kernel, as described in
  [A new backend](#A-new-backend).

```@docs
MoreMaps._run_map
```
