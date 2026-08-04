from collections import defaultdict


class EventMatcher:

    def __init__(self, max_distance=200):

        self.max_distance = max_distance

    def match(self, events):

        # signature -> liste des index
        buckets = defaultdict(list)

        for index, event in enumerate(events):

            if event.signature is None:
                continue

            buckets[event.signature].append(index)

        twins = {}
        used = set()

        for signature, indices in buckets.items():

            for index in indices:

                if index in used:
                    continue

                best_candidate = None
                best_distance = None

                for candidate in indices:

                    if candidate == index:
                        continue

                    if candidate in used:
                        continue

                    distance = abs(candidate - index)

                    if distance > self.max_distance:
                        continue

                    if best_distance is None or distance < best_distance:

                        best_distance = distance
                        best_candidate = candidate

                if best_candidate is None:
                    continue

                twins[index] = best_candidate
                twins[best_candidate] = index

                used.add(index)
                used.add(best_candidate)

        return twins