module github.com/Paca-AI/first-party/github

go 1.24

require github.com/Paca-AI/plugin-sdk-go v0.4.3

// Remove once Paca-AI/plugin-sdk-go#20 is merged and tagged.
replace github.com/Paca-AI/plugin-sdk-go => github.com/sant1ago-da-hanoi/plugin-sdk-go v0.4.3-0.20261221121330-a6d1ba92e1c7
