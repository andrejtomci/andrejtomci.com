---
title: Smuggling requests through a Rust HTTP parser
date: 2026-08-14
summary: How two Content-Length headers got past a strict parser, and why the fix took three releases.
cves: [CVE-0000-1002]
---
This is placeholder text used only for development and visual checks. None of the products, versions or behaviour described here are real.

## The setup

The parser accepted a request with two Content-Length headers and quietly kept the second one. A front-end proxy kept the first. That disagreement is all request smuggling needs: one side believes the request ends early, the other keeps reading, and the leftover bytes become the start of someone else's request.

## Finding it

Reading the header handling code, the interesting question was what happened on a repeated field. Most of the parser used a map that overwrote earlier values. Length handling was the one place where overwriting changed how the message was framed, so it was the one place where a duplicate had to be an error.

A short test confirmed it. Sending two different lengths produced a successful parse, while the same request with a duplicated Host header was rejected. The inconsistency pointed at a missing check rather than a deliberate choice.

## The fix

The first patch rejected duplicate Content-Length headers with differing values. The second closed the case where the values matched but were written differently, such as a leading plus sign. The third made the parser reject a request that carried both Content-Length and Transfer-Encoding, which is the variant most proxies disagree about.

## What I would check next

Any parser that frames messages deserves the same three questions. What happens on a repeated length? What happens when length and chunked encoding both appear? What happens when the number is not quite a number? The answers tell you where two implementations can disagree, and disagreement is where the bugs live.
