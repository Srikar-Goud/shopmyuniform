import http from "k6/http";
import { check } from "k6";

export const options = {
  scenarios: { catalog: { executor: "per-vu-iterations", vus: 100, iterations: 1 } },
  thresholds: { http_req_failed: ["rate<0.01"], http_req_duration: ["p(95)<200"] },
};

export default function () {
  const base = "http://127.0.0.1:" + Number(__ENV.PORT || 5000) + "/api/products";
  const res = http.get(__ENV.SEARCH ? base + "?q=shirt&cursor=" : base + "?cursor=");
  check(res, { "successful product list": (r) => r.status === 200 && Array.isArray(r.json("products")) });
}
