const { createApp, ref, onMounted } = Vue

const app = createApp({
    
    setup() {
        
        const green = ref(null)
        const red = ref(null)
        const blue = ref(null)
        const yellow = ref(null)
        const lightOptions = ref(["green", "red", "blue", "yellow"])
        const lightRefs = { green, red, blue, yellow }
        const sequenceDisplayTimer = ref()
        const lightEffectTimeout = ref()
        const roundLightCount = ref(1)
        const currentIndex = ref(0)
        const isPlayerTurn = ref(false)
        const lightSequence = ref([])
        const playerStepIndex = ref(0)        
        const sounds = {
            green: new Audio("./sounds/greenLight.ogg"),
            red: new Audio("./sounds/redLight.ogg"),
            blue: new Audio("./sounds/blueLight.ogg"),
            yellow: new Audio("./sounds/yellowLight.ogg"),            
            success: new Audio("./sounds/success.ogg"),
            error: new Audio("./sounds/error.ogg")
        }
        const isSoundEnabled = ref(true)
        const messages = ref("Aguardando início do jogo...")
        const isGameRunning = ref(false)
        const score =  ref(0)
        const leaderboard = ref([])
        const leaderboardRanks = {
            0: "#ffd700",
            1: "#d3d3d3",
            2: "#d7995b",
            default: "#99ccff"
        }
        const allowRankingUpdate = ref(true)
        const replay = ref(null)
        const lastSequenceLimit = 50
        const lastSequenceTitle = ref(`Repetir até ${lastSequenceLimit} passos da última sequência`)
        const lastSequenceShown = ref([])
        
        const selectLight = (light) => {
            if(!isPlayerTurn.value) {
                return
            }
            const expectedLight = lightSequence.value[playerStepIndex.value]            
            const el = lightRefs[light]?.value
            playLightSound(light)
            el.classList.remove("highlight")
            void el.offsetWidth            
            el.classList.add("highlight")            
            lightEffectTimeout.value = setTimeout(() => {
                el.classList.remove("highlight")
            }, 500)
            if(light === expectedLight) {
                playerStepIndex.value++
                score.value = score.value + 10
                if(playerStepIndex.value === lightSequence.value.length) {
                    setTimeout(() => {
                        playLightSound("success")
                    }, 500)                    
                    setTimeout(() => {
                        messages.value = "Próxima sequência..."
                    }, 500)                    
                    isPlayerTurn.value = false
                    playerStepIndex.value = 0
                    roundLightCount.value = lightSequence.value.length + 1
                    lightSequence.value = []
                    setTimeout(() => {
                        startHighlightSequence()
                    }, 1500)
                }
            }
            else {
                lastSequenceShown.value = [...lightSequence.value]
                setTimeout(() => {
                    playLightSound("error")
                }, 250)
                messages.value = "Game Over"
                isPlayerTurn.value = false
                roundLightCount.value = 1
                playerStepIndex.value = 0                
                isGameRunning.value = false
                setTimeout(() => {
                    checkRecord(score.value)
                }, 500)
            }
        }
        
        const startHighlightSequence = () => {            
            currentIndex.value = 0
            sequenceDisplayTimer.value = setInterval(() => {
                if(currentIndex.value >= roundLightCount.value) {
                    clearInterval(sequenceDisplayTimer.value)                    
                    isPlayerTurn.value = true
                    messages.value = "Sua vez de selecionar..."
                    return
                }                
                highlightOnce()
                currentIndex.value++                
            }, 1000)
        }

        const highlightOnce = () => {
            const index = Math.floor(Math.random() * lightOptions.value.length)
            const light = lightOptions.value[index]
            const el = lightRefs[light]?.value
            if(!el) {
                return
            }
            lightSequence.value.push(light)
            playLightSound(light)
            el.classList.remove("highlight")
            void el.offsetWidth
            el.classList.add("highlight")            
            lightEffectTimeout.value = setTimeout(() => {
                el.classList.remove("highlight")
            }, 500)
        }

        const playLightSound = (key) => {
            if(!isSoundEnabled.value) {
                return
            }
            const sound = sounds[key]
            if(!sound) {
                return
            }
            sound.pause()
            sound.currentTime = 0
            sound.play().catch(error => console.log(error))
        }

        const checkRecord = (score) => {
            if(!allowRankingUpdate.value) {
                return
            }
            leaderboard.value.sort((a, b) => b.score - a.score)
            const lastIndex = leaderboard.value.length - 1
            const lowestScore = leaderboard.value[lastIndex].score
            if(score > lowestScore) {
                let playerName = prompt("Nome para a lista de recordistas")                
                if(!playerName || playerName.trim().length === 0) {
                    playerName = "Player"
                }
                else {
                    playerName = playerName.slice(0, 20)
                }                
                leaderboard.value.pop()                
                leaderboard.value.push({ name: playerName, score })                
                leaderboard.value.sort((a, b) => b.score - a.score)
                localStorage.setItem("leaderboard", JSON.stringify(leaderboard.value))                
            }
        }

        const startGame = () => {
            isGameRunning.value = true
            score.value = 0
            lightSequence.value = []
            lastSequenceShown.value = []
            replay.value.innerHTML = ""
            replay.value.style.display = "none"
            messages.value = "Iniciando jogo..."
            if(isGameRunning.value) {
                setTimeout(() => {
                    startHighlightSequence()
                }, 1000)   
            }
        }

        const repeatLastSequence = () => {
            if(!isGameRunning.value) {
                replay.value.innerHTML = ""
                messages.value = "Essa era a sequência correta..."            
                replay.value.style.display = "flex"            
                const passedLimit = lastSequenceShown.value.length > lastSequenceLimit
                lastSequenceShown.value = lastSequenceShown.value.slice(0, lastSequenceLimit)
                const interval = setInterval(() => {
                    const light = lastSequenceShown.value.shift()
                    if(!light) {
                        clearInterval(interval)
                        return
                    }
                    const replayItem = document.createElement("div")
                    replayItem.classList.add("replay-item")
                    if(passedLimit && lastSequenceShown.value.length ===  0) {                    
                        replayItem.classList.add("replay-dots")
                        replayItem.textContent = "..."
                    }
                    else {
                        replayItem.style.backgroundColor = light
                    }
                    replay.value.appendChild(replayItem)
                }, 250)
            }
        }

        onMounted(() => {
            Object.values(sounds).forEach(sound => {
                sound.preload = "auto"
                sound.load()
            })
            const storage = localStorage.getItem("leaderboard")
            if(storage) {
                leaderboard.value = JSON.parse(storage)
            }
            else {
                const defaultLeaderboard = Array.from({ length: 10 }, (_, i) => ({
                    name: `Player ${i + 1}`,
                    score: 10
                }))
                leaderboard.value = defaultLeaderboard
                localStorage.setItem("leaderboard", JSON.stringify(leaderboard.value))
            }
        })

        return {
            green, red, blue, yellow, lightOptions, sequenceDisplayTimer, lightEffectTimeout, roundLightCount,
            currentIndex, isPlayerTurn, lightSequence, playerStepIndex, isSoundEnabled, messages, isGameRunning,
            score, leaderboard, leaderboardRanks, allowRankingUpdate, replay, lastSequenceLimit, lastSequenceTitle,
            lastSequenceShown, repeatLastSequence, selectLight, startGame
        }

    }
    
})

app.mount("#app")