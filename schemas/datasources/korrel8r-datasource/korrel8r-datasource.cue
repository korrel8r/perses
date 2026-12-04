package model

kind: "Korrel8rDatasource"
spec: #direct | #proxy

// Optional per-request timeout in seconds.
#timeout: timeoutSeconds?: number & >=1

#direct: close({
  directUrl: string & !=""
  #timeout
})

// Proxy shape will be tightened against the Perses HTTPProxy schema when
// the target Perses plugin API/version is finalized.
#proxy: close({
  proxy: {
    kind: "HTTPProxy"
    spec: {
      url: string & !=""
      ...
    }
  }
  #timeout
})
